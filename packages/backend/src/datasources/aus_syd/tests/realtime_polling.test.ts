import { Response } from "node-fetch";
import { CongestionLevel, TripDescriptor$ScheduleRelationship, type VehiclePosition, VehicleStopStatus } from "~/types";
import type { QueryApi } from "../api";
import { FeedMessage, TripDescriptor_ScheduleRelationship, VehiclePosition_CongestionLevel, VehiclePosition_OccupancyStatus, VehiclePosition_VehicleStopStatus } from "../gtfs-realtime.generated";
import { checkForRealtimeUpdate, initialize } from "../realtime_polling";
import { lightrail_cbdandsoutheast } from "../sources/";

const START_TIME = Date.UTC(2026, 11, 14);

function aFeedWithOneLightRailVehicle(): Buffer {
    const trip = {
        trip_id: "1234.T1.1-L2-sj2-1.1.H",
        route_id: "IWLR-191",
        direction_id: 1,
        start_time: "08:00:00",
        start_date: "20261214",
        schedule_relationship: TripDescriptor_ScheduleRelationship.SCHEDULED,
    };
    const vehicle = { id: "LR42", label: "Randwick", license_plate: "ABC123" };
    const position = { latitude: -33.875, longitude: 151.25, bearing: -90, odometer: 1234, speed: 7.5 };
    const vehiclePosition = {
        trip,
        vehicle,
        position,
        current_stop_sequence: 3,
        stop_id: "2000441",
        current_status: VehiclePosition_VehicleStopStatus.IN_TRANSIT_TO,
        timestamp: (START_TIME / 1000) - 30,
        congestion_level: VehiclePosition_CongestionLevel.RUNNING_SMOOTHLY,
        occupancy_status: VehiclePosition_OccupancyStatus.FEW_SEATS_AVAILABLE,
    };
    const header = { gtfs_realtime_version: "2.0", timestamp: START_TIME / 1000 };
    const entity = { id: "1", vehicle: vehiclePosition };
    const feed = FeedMessage.fromPartial({ header, entity: [entity] });
    return Buffer.from(FeedMessage.encode(feed).finish());
}

describe("checkForRealtimeUpdate", () => {
    it("decodes vehicle positions, keeping only the fields the source allows", async () => {
        const feed = aFeedWithOneLightRailVehicle();
        const requestedUrls: string[] = [];
        const queryApi: QueryApi = async url => {
            requestedUrls.push(url);
            return new Response(feed);
        };
        const vehicleUpdates: VehiclePosition[] = [];
        const addVehicleUpdate = (vp: VehiclePosition) => {
            vehicleUpdates.push(vp);
            return true;
        };
        await initialize([lightrail_cbdandsoutheast], queryApi, () => START_TIME, () => true, addVehicleUpdate);

        const updated = await checkForRealtimeUpdate();

        expect(updated).toBe(true);
        expect(requestedUrls).toEqual([lightrail_cbdandsoutheast.url]);
        const expectedTrip = {
            trip_id: "1234.T1.1-L2-sj2-1.1.H",
            route_id: "IWLR-191",
            direction_id: 1,
            start_time: "08:00:00",
            start_date: "20261214",
            schedule_relationship: TripDescriptor$ScheduleRelationship.SCHEDULED,
        };
        const expectedVehicle = { id: "LR42", label: "Randwick" };
        const expectedPosition = { latitude: -33.875, longitude: 151.25, bearing: 270, speed: 7.5 };
        const expectedVehiclePosition: VehiclePosition = {
            trip: expectedTrip,
            vehicle: expectedVehicle,
            position: expectedPosition,
            current_stop_sequence: 3,
            stop_id: "2000441",
            current_status: VehicleStopStatus.IN_TRANSIT_TO,
            timestamp: (START_TIME / 1000) - 30,
            congestion_level: CongestionLevel.RUNNING_SMOOTHLY,
        };
        expect(vehicleUpdates).toEqual([expectedVehiclePosition]);
    });

    it("waits 12 seconds after a successful update before polling again", async () => {
        const feed = aFeedWithOneLightRailVehicle();
        let requests = 0;
        const queryApi: QueryApi = async () => {
            requests++;
            return new Response(feed);
        };
        // starts well after the previous test's update, which the module still remembers
        let time = START_TIME + 60_000;
        await initialize([lightrail_cbdandsoutheast], queryApi, () => time, () => true, () => true);

        expect(await checkForRealtimeUpdate()).toBe(true);
        time += 11_999;
        expect(await checkForRealtimeUpdate()).toBe(false);
        time += 2;
        expect(await checkForRealtimeUpdate()).toBe(true);

        expect(requests).toBe(2);
    });
});
