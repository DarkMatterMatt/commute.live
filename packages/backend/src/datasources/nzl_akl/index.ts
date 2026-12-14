import type { DataSource } from "~/types";
import { createApiClient } from "./api";
import { makeId, regionCode } from "./id";
import { checkForRealtimeUpdate, getStatus as getRealtimeStatus, getTripUpdates, getVehicleUpdates, initializeRealtime, registerTripUpdateListener, registerVehicleUpdateListener } from "./realtime";
import { checkForStaticUpdate, getDatabase, getStatus as getStaticStatus, initializeStatic } from "./static";
import { getIdByTripId, getRoutesSummary, getRouteSummary, getShapes, getTripIdByTripDetails } from "./static_queries";

export interface AucklandTransportApiKeys {
    /** Used for APIs: `/v2/realtime-streaming`, and `/trip-allocations/v3`. */
    dvs: string;
    /** Used for APIs: `/gtfs/v3`, `/realtime/legacy`, and `/mobile/streaming/v1`. */
    ptd: string;
}

const GTFS_URL = "https://gtfs.at.govt.nz/gtfs.zip";

const REALTIME_API_URL = "https://api.at.govt.nz/realtime/legacy";

const STATIC_API_URL = "https://api.at.govt.nz/gtfs/v3";

const WS_URL = "wss://mobile.at.govt.nz/mobile/streaming/v1";

export function createNzlAkl(apiKeys: AucklandTransportApiKeys): DataSource {
    const wsUrl = `${WS_URL}?subscription_key=${apiKeys.dvs}`;
    const queryApi = createApiClient(apiKeys.ptd);
    return {
        code: regionCode,

        location: { lat: -36.8484, lng: 174.7633 },

        country: "New Zealand",

        region: "Auckland",

        // eslint-disable-next-line max-len
        attributionHTML: 'Transit information from <a href="https://at.govt.nz/about-us/at-data-sources/">Auckland Transport</a> / <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>',

        defaultZoom: 13,

        defaultRouteIds: [makeId("25B"), makeId("70")],

        checkForRealtimeUpdate,

        checkForStaticUpdate,

        getIdByTripId: tripId =>
            getIdByTripId(getDatabase(), tripId),

        getRouteSummary: id =>
            getRouteSummary(getDatabase(), id),

        getRoutesSummary: () =>
            getRoutesSummary(getDatabase()),

        getShapes: id =>
            getShapes(getDatabase(), id),

        getStatus: async () => ({
            realtime: await getRealtimeStatus(),
            static: await getStaticStatus(),
        }),

        getTripIdByTripDetails: (routeId, directionId, startTime) =>
            getTripIdByTripDetails(getDatabase(), routeId, directionId, startTime),

        getTripUpdates: shortName =>
            getTripUpdates(getDatabase(), shortName),

        getVehicleUpdates: shortName =>
            getVehicleUpdates(getDatabase(), shortName),

        initialize: async cacheDir => {
            await Promise.all([
                initializeRealtime(cacheDir, wsUrl, REALTIME_API_URL, queryApi),
                initializeStatic(cacheDir, GTFS_URL, STATIC_API_URL, queryApi),
            ]);
        },

        registerTripUpdateListener,

        registerVehicleUpdateListener,
    };
}
