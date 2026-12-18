import { readFileSync } from "node:fs";
import Database from "better-sqlite3";
import { Response } from "node-fetch";
import { CongestionLevel, TripDescriptor$ScheduleRelationship, type VehiclePosition, VehicleStopStatus } from "~/types";
import type { QueryApi } from "../api";
import { FeedMessage, VehiclePosition_OccupancyStatus } from "../gtfs-realtime.generated";
import { RealtimePoller } from "../realtime_polling";
import { lightrail_cbdandsoutheast } from "../sources/";

// lightrail_cbdandsoutheast.pb is a response from the real feed, captured at this time
const SNAPSHOT_TIME = Date.UTC(2026, 11, 14, 8, 55, 46);

const FIRST_SNAPSHOT_TRIP = {
    trip_id: "48002-10655:1000",
    route_id: "1001_L2",
    direction_id: 1,
    start_time: "19:25:00",
    start_date: "20261214",
    schedule_relationship: TripDescriptor$ScheduleRelationship.SCHEDULED,
};
const FIRST_SNAPSHOT_POSITION = { latitude: -33.86555862426758, longitude: 151.207275390625, bearing: 4, speed: 6 };
const FIRST_SNAPSHOT_VEHICLE: VehiclePosition = {
    trip: FIRST_SNAPSHOT_TRIP,
    vehicle: { id: "X32-X42", label: "X32-X42" },
    position: FIRST_SNAPSHOT_POSITION,
    current_stop_sequence: 12,
    stop_id: "2000455",
    current_status: VehicleStopStatus.IN_TRANSIT_TO,
    timestamp: 1797238532,
    congestion_level: CongestionLevel.CONGESTION,
};

function aLightRailSnapshot(): Buffer {
    return readFileSync(new URL("./fixtures/lightrail_cbdandsoutheast.pb", import.meta.url));
}

function aFakeApi(feed: Buffer, requestedUrls: string[]): QueryApi {
    return async url => {
        requestedUrls.push(url);
        return new Response(feed);
    };
}

describe("RealtimePoller.checkForRealtimeUpdate", () => {
    it("decodes every vehicle position in the feed", async () => {
        const requestedUrls: string[] = [];
        const queryApi = aFakeApi(aLightRailSnapshot(), requestedUrls);
        const vehicleUpdates: VehiclePosition[] = [];
        const addVehicleUpdate = (vp: VehiclePosition) => {
            vehicleUpdates.push(vp);
            return true;
        };
        const poller = new RealtimePoller({
            sources: [lightrail_cbdandsoutheast],
            queryApi,
            now: () => SNAPSHOT_TIME,
            getDatabase: () => new Database(":memory:"),
            addTripUpdate: () => true,
            addVehicleUpdate,
        });

        const updated = await poller.checkForRealtimeUpdate();

        expect(updated).toBe(true);
        expect(requestedUrls).toEqual([lightrail_cbdandsoutheast.url]);
        expect(vehicleUpdates).toHaveLength(14);
        expect(vehicleUpdates[0]).toEqual(FIRST_SNAPSHOT_VEHICLE);
    });

    it("drops fields the source doesn't keep and normalises negative bearings", async () => {
        // the light rail feed doesn't send these fields, so they're added to a real vehicle
        const snapshot = FeedMessage.decode(aLightRailSnapshot());
        const realVehiclePosition = snapshot.entity[0]?.vehicle;
        const vehicle = { ...realVehiclePosition?.vehicle, license_plate: "LR1234" };
        const position = { ...realVehiclePosition?.position, bearing: -90, odometer: 1234 };
        const vehiclePosition = {
            ...realVehiclePosition,
            vehicle,
            position,
            occupancy_status: VehiclePosition_OccupancyStatus.FEW_SEATS_AVAILABLE,
        };
        const entity = { id: "1", vehicle: vehiclePosition };
        const feed = FeedMessage.fromPartial({ header: snapshot.header, entity: [entity] });
        const queryApi = aFakeApi(Buffer.from(FeedMessage.encode(feed).finish()), []);
        const vehicleUpdates: VehiclePosition[] = [];
        const addVehicleUpdate = (vp: VehiclePosition) => {
            vehicleUpdates.push(vp);
            return true;
        };
        const poller = new RealtimePoller({
            sources: [lightrail_cbdandsoutheast],
            queryApi,
            now: () => SNAPSHOT_TIME,
            getDatabase: () => new Database(":memory:"),
            addTripUpdate: () => true,
            addVehicleUpdate,
        });

        await poller.checkForRealtimeUpdate();

        const expectedPosition = { ...FIRST_SNAPSHOT_POSITION, bearing: 270 };
        const expectedVehiclePosition = { ...FIRST_SNAPSHOT_VEHICLE, position: expectedPosition };
        expect(vehicleUpdates).toEqual([expectedVehiclePosition]);
    });

    it("waits 12 seconds after a successful update before polling again", async () => {
        const requestedUrls: string[] = [];
        const queryApi = aFakeApi(aLightRailSnapshot(), requestedUrls);
        let time = SNAPSHOT_TIME;
        const poller = new RealtimePoller({
            sources: [lightrail_cbdandsoutheast],
            queryApi,
            now: () => time,
            getDatabase: () => new Database(":memory:"),
            addTripUpdate: () => true,
            addVehicleUpdate: () => true,
        });

        expect(await poller.checkForRealtimeUpdate()).toBe(true);
        time += 11_999;
        expect(await poller.checkForRealtimeUpdate()).toBe(false);
        time += 2;
        expect(await poller.checkForRealtimeUpdate()).toBe(true);

        expect(requestedUrls).toHaveLength(2);
    });
});
