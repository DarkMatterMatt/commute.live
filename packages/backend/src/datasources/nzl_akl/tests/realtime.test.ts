import { readFileSync } from "node:fs";
import { Preconditions } from "@commutelive/common";
import Database from "better-sqlite3";
import { Response } from "node-fetch";
import type { MultiPersistentWebSocketOpts } from "~/helpers";
import { makeId } from "../id";
import { RealtimeData } from "../realtime";
import type { WebSocketConnections } from "../realtime_websocket";

// real trip updates from AT's WebSocket: the newer then the older update for one route 64 trip,
// then an update for route 170
const MESSAGES = readFileSync(new URL("./fixtures/websocket_trip_updates.ndjson", import.meta.url), "utf8")
    .trimEnd().split("\n");

// three seconds after the newest update's timestamp
const NOW = 1797725400_000;

function aFakeConnection(): WebSocketConnections {
    return {
        getLastReceive: () => 0,
        readyState: 1,
        send: () => {},
        terminate: () => {},
    };
}

function aRoute64Database(): Database.Database {
    const db = new Database(":memory:");
    db.exec("CREATE TABLE routes (route_id TEXT, route_short_name TEXT)");
    db.exec("CREATE TABLE trips (route_id TEXT, trip_id TEXT)");
    db.prepare("INSERT INTO routes VALUES (?, ?)").run("64-202", "64");
    db.prepare("INSERT INTO trips VALUES (?, ?)").run("64-202", "1389-06408-45720-2-4d01d004");
    return db;
}

describe("RealtimeData.getTripUpdates", () => {
    let realtimeData: RealtimeData | undefined;

    afterEach(() => {
        realtimeData?.close();
    });

    it("returns the newest update for each of the route's trips", async () => {
        const db = aRoute64Database();
        const connections: MultiPersistentWebSocketOpts[] = [];
        realtimeData = new RealtimeData({
            wsUrl: "wss://mobile.at.govt.nz/mobile/streaming/v1",
            realtimeApiUrl: "https://api.at.govt.nz/realtime/legacy",
            queryApi: async () => new Response(null, { status: 404 }),
            connect: opts => {
                connections.push(opts);
                return aFakeConnection();
            },
            getDatabase: () => db,
            now: () => NOW,
        });
        const [connection] = connections;
        Preconditions.assert(connection?.onMessage != null);

        for (const message of MESSAGES) {
            connection.onMessage(0, message);
        }

        const updates = await realtimeData.getTripUpdates(makeId("64"));
        const timestampsByTripId = [...updates].map(([tripId, tu]) => [tripId, tu.timestamp]);
        expect(timestampsByTripId).toEqual([["1389-06408-45720-2-4d01d004", 1797725397]]);
    });
});
