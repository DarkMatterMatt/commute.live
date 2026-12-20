import { Preconditions, sleep } from "@commutelive/common";
import Graceful from "node-graceful";
import type { DataSource, SqlDatabase } from "~/types";
import { createApiClient } from "./api";
import { makeId, regionCode } from "./id";
import { RealtimeData } from "./realtime";
import type { NSWSource } from "./realtime_polling";
import { buses, ferries_sydneyferries, lightrail_cbdandsoutheast, lightrail_innerwest, lightrail_newcastle, metro, nswtrains, sydneytrains } from "./sources/";
import { StaticData } from "./static";
import { getIdByTripId, getRoutesSummary, getRouteSummary, getShapes, getTripIdByTripDetails } from "./static_queries";

const GTFS_URL = "https://api.transport.nsw.gov.au/v1/publictransport/timetables/complete/gtfs";

const REALTIME_API_URLS: NSWSource[] = [
    buses,
    ferries_sydneyferries,
    lightrail_cbdandsoutheast,
    lightrail_innerwest,
    lightrail_newcastle,
    metro,
    nswtrains,
    sydneytrains,
];

export function createAusSyd(apiKey: string): DataSource {
    const queryApi = createApiClient(apiKey);

    let staticData: StaticData | undefined;

    let realtimeData: RealtimeData | undefined;

    const getStaticData = () => Preconditions.checkExists(staticData, "Static data is not initialized yet.");

    const getRealtimeData = () => Preconditions.checkExists(realtimeData, "Realtime data is not initialized yet.");

    const getDatabase = (): SqlDatabase => getStaticData().getDatabase();

    return {
        code: regionCode,

        location: { lat: -33.8869, lng: 151.1866 },

        country: "Australia",

        region: "New South Wales",

        // eslint-disable-next-line max-len
        attributionHTML: 'Transit information from <a href="https://opendata.transport.nsw.gov.au/">Transport for NSW</a> / <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>',

        defaultZoom: 13,

        defaultRouteIds: [makeId(700, "333"), makeId(2, "T8"), makeId(4, "F8")],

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
            const newStaticData = new StaticData({ cacheDir, gtfsUrl: GTFS_URL, queryApi, sleep });
            staticData = newStaticData;
            Graceful.on("exit", () => newStaticData.close());
            const newRealtimeData = new RealtimeData({
                sources: REALTIME_API_URLS,
                queryApi,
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
