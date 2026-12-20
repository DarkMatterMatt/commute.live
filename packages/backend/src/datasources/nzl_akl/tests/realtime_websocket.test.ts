import { readFileSync } from "node:fs";
import { Preconditions } from "@commutelive/common";
import type { MultiPersistentWebSocketOpts } from "~/helpers";
import { OccupancyStatus, TripDescriptor$ScheduleRelationship, type TripUpdate, TripUpdate$StopTimeUpdate$ScheduleRelationship, type VehiclePosition } from "~/types";
import { type AucklandTransportData, fixTripUpdate, RealtimeWebSocket, type WebSocketConnections } from "../realtime_websocket";

const WS_URL = "wss://mobile.at.govt.nz/mobile/streaming/v1";

// a real trip update and vehicle position for bus RT1512 on route 170, as AT's WebSocket sent them
const [TRIP_UPDATE_MESSAGE, VEHICLE_POSITION_MESSAGE] = readFileSync(
    new URL("./fixtures/websocket_route_170.ndjson", import.meta.url), "utf8").trimEnd().split("\n");

// six seconds after the trip update's timestamp
const NOW = 1797725400_000;

function aFakeConnection(sent: string[]): WebSocketConnections {
    return {
        getLastReceive: () => 0,
        readyState: 1,
        send: (_wsIdx: number, data: string) => {
            sent.push(data);
        },
        terminate: () => {},
    };
}

describe("fixTripUpdate", () => {
    test.each([
        [5, TripDescriptor$ScheduleRelationship.REPLACEMENT],
        [6, TripDescriptor$ScheduleRelationship.DUPLICATED],
        [7, TripDescriptor$ScheduleRelationship.DELETED],
        [8, TripDescriptor$ScheduleRelationship.NEW],
    ])("parses TripDescriptor.schedule_relationship=%j", (value, expected) => {
        const input: AucklandTransportData<TripUpdate> = {
            trip: {
                trip_id: "TRIP123",
                schedule_relationship: value,
            },
            stop_time_update: [],
        };
        const result = fixTripUpdate(input);

        expect(result.trip.schedule_relationship).toBe(expected);
    });
});

describe("RealtimeWebSocket", () => {
    it("subscribes when a connection opens and decodes AT's camelCase messages", async () => {
        const connections: MultiPersistentWebSocketOpts[] = [];
        const sent: string[] = [];
        const tripUpdates: TripUpdate[] = [];
        const vehicleUpdates: VehiclePosition[] = [];
        const webSocket = new RealtimeWebSocket({
            url: WS_URL,
            now: () => NOW,
            connect: opts => {
                connections.push(opts);
                return aFakeConnection(sent);
            },
            addTripUpdate: tu => {
                tripUpdates.push(tu);
                return true;
            },
            addVehicleUpdate: vp => {
                vehicleUpdates.push(vp);
                return true;
            },
        });
        const [connection] = connections;
        Preconditions.assert(connection?.onOpen != null && connection.onMessage != null);

        connection.onOpen(0);
        connection.onMessage(0, TRIP_UPDATE_MESSAGE);
        connection.onMessage(0, VEHICLE_POSITION_MESSAGE);

        expect(sent).toEqual([JSON.stringify({ filters: {}, query: "{ id vehicle tripUpdate trip_update alert }" })]);
        const trip = {
            direction_id: 0,
            route_id: "170-203",
            schedule_relationship: TripDescriptor$ScheduleRelationship.SCHEDULED,
            start_date: "20261220",
            start_time: "12:50:00",
            trip_id: "1089-17029-46200-2-47df6bb7",
        };
        const vehicle = { id: "22512", label: "RT1512", license_plate: "KBP803" };
        const stopTimeUpdate = {
            arrival: { delay: 114, time: 1797725394, uncertainty: 0 },
            schedule_relationship: TripUpdate$StopTimeUpdate$ScheduleRelationship.SCHEDULED,
            stop_id: "5914-233d0cdc",
            stop_sequence: 19,
        };
        expect(tripUpdates).toEqual([{
            delay: 114,
            stop_time_update: [stopTimeUpdate],
            timestamp: 1797725394,
            trip,
            vehicle,
        }]);
        const position = { bearing: 23, latitude: -36.910165299999996, longitude: 174.6831841, speed: 15 };
        expect(vehicleUpdates).toEqual([{
            occupancy_status: OccupancyStatus.MANY_SEATS_AVAILABLE,
            position,
            timestamp: 1797725384,
            trip,
            vehicle,
        }]);
        expect(await webSocket.getStatus()).toMatchObject({
            recentTripUpdatesAverageAge: 6000,
            recentVehiclePositionsAverageAge: 16000,
        });
    });

    it("backs off after consecutive errors and starts again from the shortest delay once a connection opens", () => {
        const connections: MultiPersistentWebSocketOpts[] = [];
        new RealtimeWebSocket({
            url: WS_URL,
            now: () => NOW,
            connect: opts => {
                connections.push(opts);
                return aFakeConnection([]);
            },
            addTripUpdate: () => true,
            addVehicleUpdate: () => true,
        });
        const [connection] = connections;
        Preconditions.assert(connection?.onError != null && connection.onOpen != null);
        const error = new Error("Unexpected server response: 500");

        const delays = [connection.onError(1, error), connection.onError(1, error)];
        connection.onOpen(1);
        delays.push(connection.onError(1, error));

        expect(delays).toEqual([3000, 8000, 3000]);
    });
});
