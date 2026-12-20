import { readFileSync } from "node:fs";
import { Preconditions } from "@commutelive/common";
import { Response } from "node-fetch";
import WebSocket from "ws";
import type { Logger } from "~/log";
import { OccupancyStatus, TripDescriptor$ScheduleRelationship, type TripUpdate, TripUpdate$StopTimeUpdate$ScheduleRelationship, type VehiclePosition } from "~/types";
import type { QueryApi } from "../api";
import { RealtimePoller } from "../realtime_polling";

const REALTIME_API_URL = "https://api.at.govt.nz/realtime/legacy";

// realtime_legacy.json holds two entities from a real response captured at 1:48am in Auckland
const SNAPSHOT_TIME = Date.UTC(2026, 11, 14, 12, 48, 24);

function aRealtimeSnapshot(): Buffer {
    return readFileSync(new URL("./fixtures/realtime_legacy.json", import.meta.url));
}

function aFakeLogger(errors: unknown[]): Logger {
    const ignore = () => {};
    return {
        label: "test",
        debug: ignore,
        verbose: ignore,
        info: ignore,
        warn: ignore,
        error: (_message, ...moreObjects) => errors.push(...moreObjects),
    };
}

function aFakeApi(requestedUrls: string[]): QueryApi {
    return async url => {
        requestedUrls.push(url);
        return new Response(aRealtimeSnapshot());
    };
}

describe("RealtimePoller.checkForRealtimeUpdate", () => {
    it("decodes trip updates and vehicle positions from the feed", async () => {
        const requestedUrls: string[] = [];
        const tripUpdates: TripUpdate[] = [];
        const vehicleUpdates: VehiclePosition[] = [];
        const poller = new RealtimePoller({
            url: REALTIME_API_URL,
            queryApi: aFakeApi(requestedUrls),
            now: () => SNAPSHOT_TIME,
            getWebSocketReadyState: () => WebSocket.CLOSED,
            addTripUpdate: tu => {
                tripUpdates.push(tu);
                return true;
            },
            addVehicleUpdate: vp => {
                vehicleUpdates.push(vp);
                return true;
            },
            logger: aFakeLogger([]),
        });

        const updated = await poller.checkForRealtimeUpdate();

        expect(updated).toBe(true);
        expect(requestedUrls).toEqual([REALTIME_API_URL]);
        const expectedStopTimeUpdate = {
            stop_sequence: 2,
            arrival: { delay: 392, time: 1797250592, uncertainty: 0 },
            stop_id: "9712-56cf7232",
            schedule_relationship: TripUpdate$StopTimeUpdate$ScheduleRelationship.SCHEDULED,
        };
        const expectedTripUpdateTrip = {
            trip_id: "902-98011-88200-1-cdd3d9f0",
            start_time: "24:30:00",
            start_date: "20261214",
            schedule_relationship: TripDescriptor$ScheduleRelationship.SCHEDULED,
            route_id: "MTIA-209",
            direction_id: 0,
        };
        const expectedTripUpdate: TripUpdate = {
            trip: expectedTripUpdateTrip,
            stop_time_update: [expectedStopTimeUpdate],
            vehicle: { id: "512004656", label: "Discovery 6 (D6)", license_plate: "ZMU7402" },
            timestamp: 1797250668,
            delay: 392,
        };
        expect(tripUpdates).toEqual([expectedTripUpdate]);
        const expectedVehicleTrip = {
            trip_id: "1023-62212-81420-2-e4582dd0",
            start_time: "22:37:00",
            start_date: "20261214",
            schedule_relationship: TripDescriptor$ScheduleRelationship.SCHEDULED,
            route_id: "RBS-402",
            direction_id: 1,
        };
        const expectedVehiclePosition: VehiclePosition = {
            trip: expectedVehicleTrip,
            position: { latitude: -36.950376299999995, longitude: 174.899545, bearing: 267, speed: 0 },
            timestamp: 1797252460,
            vehicle: { id: "64059", label: "GB4059", license_plate: "GCP694" },
            occupancy_status: OccupancyStatus.MANY_SEATS_AVAILABLE,
        };
        expect(vehicleUpdates).toEqual([expectedVehiclePosition]);
    });

    it("waits 18 seconds after a successful update before polling again", async () => {
        const requestedUrls: string[] = [];
        let time = SNAPSHOT_TIME;
        const poller = new RealtimePoller({
            url: REALTIME_API_URL,
            queryApi: aFakeApi(requestedUrls),
            now: () => time,
            getWebSocketReadyState: () => WebSocket.CLOSED,
            addTripUpdate: () => true,
            addVehicleUpdate: () => true,
            logger: aFakeLogger([]),
        });

        expect(await poller.checkForRealtimeUpdate()).toBe(true);
        time += 17_999;
        expect(await poller.checkForRealtimeUpdate()).toBe(false);
        time += 2;
        expect(await poller.checkForRealtimeUpdate()).toBe(true);

        expect(requestedUrls).toHaveLength(2);
    });

    it("doesn't poll overnight while the WebSocket is open", async () => {
        const requestedUrls: string[] = [];
        const poller = new RealtimePoller({
            url: REALTIME_API_URL,
            queryApi: aFakeApi(requestedUrls),
            now: () => SNAPSHOT_TIME,
            getWebSocketReadyState: () => WebSocket.OPEN,
            addTripUpdate: () => true,
            addVehicleUpdate: () => true,
            logger: aFakeLogger([]),
        });

        expect(await poller.checkForRealtimeUpdate()).toBe(false);

        expect(requestedUrls).toEqual([]);
    });

    it("logs an empty response as an error naming the URL", async () => {
        const loggedErrors: unknown[] = [];
        const poller = new RealtimePoller({
            url: REALTIME_API_URL,
            queryApi: async () => new Response(""),
            now: () => SNAPSHOT_TIME,
            getWebSocketReadyState: () => WebSocket.CLOSED,
            addTripUpdate: () => true,
            addVehicleUpdate: () => true,
            logger: aFakeLogger(loggedErrors),
        });

        expect(await poller.checkForRealtimeUpdate()).toBe(false);

        const [err] = loggedErrors;
        Preconditions.assert(err instanceof Error);
        expect(err.message).toBe(`Got an invalid response from ${REALTIME_API_URL}`);
        Preconditions.assert(err.cause instanceof SyntaxError);
        expect(err.cause.message).toBe("Unexpected end of JSON input");
    });
});
