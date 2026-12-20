import { Preconditions, sleep } from "@commutelive/common";
import fetch from "node-fetch";
import Graceful from "node-graceful";
import { MultiPersistentWebSocket } from "~/helpers";
import type { DataSource, SqlDatabase } from "~/types";
import { createApiClient } from "./api";
import { makeId, regionCode } from "./id";
import { RealtimeData } from "./realtime";
import { StaticData } from "./static";
import { getIdByTripId, getRoutesSummary, getRouteSummary, getShapes, getTripIdByTripDetails } from "./static_queries";

export interface AucklandTransportApiKeys {
    /** Used for `/mobile/streaming/v1`, `/v2/realtime-streaming`, and `/trip-allocations/v3`. */
    dvs: string;
    /** Used for `/gtfs/v3`, and `/realtime/legacy`. */
    ptd: string;
}

const GTFS_URL = "https://gtfs.at.govt.nz/gtfs.zip";

const REALTIME_API_URL = "https://api.at.govt.nz/realtime/legacy";

const STATIC_API_URL = "https://api.at.govt.nz/gtfs/v3";

const WS_URL = "wss://mobile.at.govt.nz/mobile/streaming/v1";

export function createNzlAkl(apiKeys: AucklandTransportApiKeys): DataSource {
    const wsUrl = `${WS_URL}?subscription_key=${apiKeys.dvs}`;
    const queryApi = createApiClient(apiKeys.ptd);

    let staticData: StaticData | undefined;

    let realtimeData: RealtimeData | undefined;

    const getStaticData = () => Preconditions.checkExists(staticData, "Static data is not initialized yet.");

    const getRealtimeData = () => Preconditions.checkExists(realtimeData, "Realtime data is not initialized yet.");

    const getDatabase = (): SqlDatabase => getStaticData().getDatabase();

    return {
        code: regionCode,

        location: { lat: -36.8484, lng: 174.7633 },

        country: "New Zealand",

        region: "Auckland",

        // eslint-disable-next-line max-len
        attributionHTML: 'Transit information from <a href="https://at.govt.nz/about-us/at-data-sources/">Auckland Transport</a> / <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>',

        defaultZoom: 13,

        defaultRouteIds: [makeId("25B"), makeId("70")],

        checkForRealtimeUpdate: () => getRealtimeData().checkForRealtimeUpdate(),

        checkForStaticUpdate: () => getStaticData().checkForStaticUpdate(),

        getIdByTripId: tripId =>
            getIdByTripId(getDatabase(), tripId),

        getRouteSummary: id =>
            getRouteSummary(getDatabase(), id),

        getRoutesSummary: () =>
            getRoutesSummary(getDatabase()),

        getShapes: id =>
            getShapes(getDatabase(), id),

        getStatus: async () => ({
            realtime: await getRealtimeData().getStatus(),
            static: await getStaticData().getStatus(),
        }),

        getTripIdByTripDetails: (routeId, directionId, startTime) =>
            getTripIdByTripDetails(getDatabase(), routeId, directionId, startTime),

        getTripUpdates: shortName =>
            getRealtimeData().getTripUpdates(shortName),

        getVehicleUpdates: shortName =>
            getRealtimeData().getVehicleUpdates(shortName),

        initialize: async cacheDir => {
            const newStaticData = new StaticData({
                cacheDir,
                fetchGtfs: (url, headers) => fetch(url, { headers }),
                gtfsUrl: GTFS_URL,
                queryApi,
                sleep,
                staticApiUrl: STATIC_API_URL,
            });
            staticData = newStaticData;
            Graceful.on("exit", () => newStaticData.close());
            const newRealtimeData = new RealtimeData({
                wsUrl,
                realtimeApiUrl: REALTIME_API_URL,
                queryApi,
                connect: opts => new MultiPersistentWebSocket(opts),
                getDatabase,
                now: Date.now,
            });
            realtimeData = newRealtimeData;
            Graceful.on("exit", () => newRealtimeData.close());
            await newStaticData.initialize();
        },

        registerTripUpdateListener: listener =>
            getRealtimeData().registerTripUpdateListener(listener),

        registerVehicleUpdateListener: listener =>
            getRealtimeData().registerVehicleUpdateListener(listener),
    };
}
