import { URLSearchParams } from "node:url";
import type { Id, RegionCode } from "@commutelive/common";
import Graceful from "node-graceful";
import uWS, { type TemplatedApp, type us_listen_socket } from "uWebSockets.js";
import { getStatus as getDataSourcesStatus, getMQTTForTripUpdates, getMQTTForVehicleUpdates } from "~/datasources/";
import { getLogger } from "~/log";
import type { DataSource, TripUpdate, VehiclePosition, WebSocket, WSUserData } from "~/types";
import apiRoutes, { defaultRoute as defaultApiRoute, initialize as initializeGetRoutes } from "./api/";
import type { GetRouteInitializeOpts } from "./api/get_route";
import { convertTripUpdate, convertVehiclePosition } from "./transmission";
import wsRoutes, { defaultRoute as defaultWsRoute, initialize as initializeWsRoutes } from "./ws/";
import type { WebSocketRouteInitializeOpts } from "./ws/websocket_route";

const WS_CODE_CLOSE_GOING_AWAY = 1001;

const log = getLogger("server");

export interface SslConfig {
    certFile: string;
    keyFile: string;
}

export interface StartOpts {
    port: number;
    ssl: SslConfig | undefined;
    commit: string | undefined;
    availableRegions: RegionCode[];
    getRegion: (region: string) => DataSource | null;
    regions: DataSource[];
    initializeGetRouteOpts: GetRouteInitializeOpts;
    initializeWebSocketRouteOpts: WebSocketRouteInitializeOpts;
}

export interface Server {
    publishTripUpdate: (id: Id, tu: TripUpdate) => void;
    publishVehiclePosition: (id: Id, vp: VehiclePosition) => void;
}

export async function startServer({
    port,
    ssl,
    commit,
    availableRegions,
    getRegion,
    regions,
    initializeGetRouteOpts,
    initializeWebSocketRouteOpts,
}: StartOpts): Promise<Server> {
    const app = ssl == null ? uWS.App() : uWS.SSLApp({
        key_file_name: ssl.keyFile,
        cert_file_name: ssl.certFile,
    });

    await initializeGetRoutes(initializeGetRouteOpts);
    await initializeWsRoutes(initializeWebSocketRouteOpts);

    const activeWebSockets = new Set<WebSocket>();
    let listenSocket: us_listen_socket;

    Graceful.on("exit", async () => {
        log.debug("Current status.", {
            activeWebSockets: activeWebSockets.size,
            version: process.env.npm_package_version,
            regions: await getDataSourcesStatus(),
        });

        for (const ws of activeWebSockets.values()) {
            ws.end(WS_CODE_CLOSE_GOING_AWAY, "Server is shutting down");
        }
        uWS.us_listen_socket_close(listenSocket);
    });

    app.ws<WSUserData>("/v3/websocket", {
        open: ws => {
            activeWebSockets.add(ws);
        },

        close: ws => {
            activeWebSockets.delete(ws);
        },

        message: (ws, message) => {
            if (!message.byteLength) {
                ws.send(JSON.stringify({
                    status: "error",
                    message: "No data received. Expected data in a JSON format.",
                }));
                return;
            }
            let json;
            try {
                json = JSON.parse(new TextDecoder("utf8").decode(message));
                if (typeof json !== "object" || json == null) {
                    throw new Error("Expected an object.");
                }
            }
            catch {
                ws.send(JSON.stringify({
                    status: "error",
                    message: "Invalid JSON data received.",
                }));
                return;
            }

            const { route: routeName, seq, ...params } = json;

            if (typeof routeName !== "string" || routeName === "") {
                ws.send(JSON.stringify({
                    status: "error",
                    message: "Missing required field: route.",
                }));
                return;
            }

            if (typeof seq !== "number") {
                ws.send(JSON.stringify({
                    status: "error",
                    message: "Missing required field: seq.",
                }));
                return;
            }

            const route = wsRoutes.get(routeName) || defaultWsRoute;
            route.createRoute({ params, seq, ws })
                .execute({
                    activeWebSockets,
                    availableRegions,
                    getRegion,
                    regions,
                });
        },
    });

    app.get("/v3/:route", (res, req) => {
        const routeName = req.getParameter(0)!;
        const params = Object.fromEntries(new URLSearchParams(req.getQuery()));
        const headers: Record<string, string> = {};
        req.forEach((k, v) => headers[k] = v);

        const route = apiRoutes.get(routeName) || defaultApiRoute;
        route.createRoute({ headers, params, res })
            .execute({
                activeWebSockets,
                availableRegions,
                commit,
                getRegion,
                regions,
            });
    });

    app.any("/*", res => {
        res.writeStatus("404 Not Found");
        res.writeHeader("Content-Type", "application/json");
        res.end(JSON.stringify({
            status: "error",
            message: "404 Not Found.",
        }));
    });

    app.listen(port, token => {
        if (token) {
            listenSocket = token;
            log.info(`Listening to port ${port}.`);
        }
    });

    return {
        publishTripUpdate: (id, tu) => publishTripUpdate(app, id, tu),
        publishVehiclePosition: (id, vp) => publishVehiclePosition(app, id, vp),
    };
}

function publishVehiclePosition(app: TemplatedApp, id: Id, vp: VehiclePosition): void {
    const mqtt = getMQTTForVehicleUpdates(id);
    const data = JSON.stringify(convertVehiclePosition(id, vp));
    app.publish(mqtt, data);
}

function publishTripUpdate(app: TemplatedApp, id: Id, tu: TripUpdate): void {
    const mqtt = getMQTTForTripUpdates(id);
    const data = JSON.stringify(convertTripUpdate(id, tu));
    app.publish(mqtt, data);
}
