import { type Id, type JSONSerializable, TimedMap } from "@commutelive/common";
import type { MultiPersistentWebSocketOpts } from "~/helpers";
import { getLogger } from "~/log";
import type { SqlDatabase, TripUpdate, TripUpdateListener, VehiclePosition, VehicleUpdateListener } from "~/types";
import type { QueryApi } from "./api";
import { RealtimePoller } from "./realtime_polling";
import { RealtimeWebSocket, type WebSocketConnections } from "./realtime_websocket";
import { getRouteIds, getTripIds } from "./static_queries";

const MINUTE = 60 * 1000;

/**
 * Trip updates older than two minutes will be ignored.
 */
const KEEP_TRIP_UPDATES_FOR = 2 * MINUTE;

/**
 * Vehicle updates older than two minutes will be ignored.
 */
const KEEP_VEHICLE_UPDATES_FOR = 2 * MINUTE;

const log = getLogger("NZLAKL/realtime");

interface RealtimeDataOpts {
    wsUrl: string;
    realtimeApiUrl: string;
    queryApi: QueryApi;
    connect: (opts: MultiPersistentWebSocketOpts) => WebSocketConnections;
    getDatabase: () => SqlDatabase;
    now: () => number;
}

export class RealtimeData {
    /**
     * Map of realtime trip updates, keyed by `trip_id`.
     */
    private readonly tripUpdates = new TimedMap<string, TripUpdate>({ defaultTtl: KEEP_TRIP_UPDATES_FOR });

    /**
     * Map of realtime vehicle updates, keyed by `vehicle_id`.
     */
    private readonly vehicleUpdates = new TimedMap<string, VehiclePosition>({ defaultTtl: KEEP_VEHICLE_UPDATES_FOR });

    /**
     * Set of functions to be executed when a trip update is received.
     */
    private readonly tripUpdateListeners = new Set<TripUpdateListener>();

    /**
     * Set of functions to be executed when a vehicle update is received.
     */
    private readonly vehicleUpdateListeners = new Set<VehicleUpdateListener>();

    private readonly webSocket = new RealtimeWebSocket({
        url: this.opts.wsUrl,
        now: this.opts.now,
        connect: this.opts.connect,
        addTripUpdate: tu => this.addTripUpdate(tu),
        addVehicleUpdate: vp => this.addVehicleUpdate(vp),
    });

    private readonly poller = new RealtimePoller({
        url: this.opts.realtimeApiUrl,
        queryApi: this.opts.queryApi,
        now: this.opts.now,
        getWebSocketReadyState: () => this.webSocket.getReadyState(),
        addTripUpdate: tu => this.addTripUpdate(tu),
        addVehicleUpdate: vp => this.addVehicleUpdate(vp),
        logger: getLogger(`${log.label}/poll`),
    });

    public constructor(
        private readonly opts: RealtimeDataOpts,
    ) {}

    public async getStatus(): Promise<JSONSerializable> {
        return {
            numberOfRecentTripUpdates: this.tripUpdates.size,
            numberOfRecentVehicleUpdates: this.vehicleUpdates.size,
            webSocket: await this.webSocket.getStatus(),
            polling: await this.poller.getStatus(),
        };
    }

    public close(): void {
        this.webSocket.terminate();
        this.tripUpdates.clear();
        this.vehicleUpdates.clear();
    }

    public async checkForRealtimeUpdate(): Promise<boolean> {
        return this.poller.checkForRealtimeUpdate();
    }

    private addTripUpdate(tripUpdate: TripUpdate): boolean {
        const tripId = tripUpdate.trip.trip_id;
        if (tripId == null) {
            // missing required information
            return false;
        }

        const lastTripUpdate = this.tripUpdates.get(tripId);
        if (lastTripUpdate?.timestamp != null && tripUpdate?.timestamp != null
                && lastTripUpdate.timestamp >= tripUpdate.timestamp) {
            // already have newer information
            return false;
        }

        // valid for two minutes
        const ttl = tripUpdate.timestamp
            ? (tripUpdate.timestamp * 1000) + KEEP_TRIP_UPDATES_FOR - this.opts.now()
            : KEEP_TRIP_UPDATES_FOR;
        if (ttl <= 0) {
            // old data
            return false;
        }

        this.tripUpdates.set(tripId, tripUpdate, ttl);
        this.tripUpdateListeners.forEach(l => l(tripUpdate));
        return true;
    }

    private addVehicleUpdate(vehicleUpdate: VehiclePosition): boolean {
        const vehicleId = vehicleUpdate.vehicle?.id;
        if (vehicleId == null || vehicleUpdate.trip == null) {
            // missing required information
            return false;
        }

        const lastVehicleUpdate = this.vehicleUpdates.get(vehicleId);
        if (lastVehicleUpdate?.timestamp != null && vehicleUpdate?.timestamp != null
                && lastVehicleUpdate.timestamp >= vehicleUpdate.timestamp) {
            // already have newer information
            return false;
        }

        // valid for two minutes
        const ttl = vehicleUpdate.timestamp
            ? (vehicleUpdate.timestamp * 1000) + KEEP_TRIP_UPDATES_FOR - this.opts.now()
            : KEEP_TRIP_UPDATES_FOR;
        if (ttl <= 0) {
            // old data
            return false;
        }

        this.vehicleUpdates.set(vehicleId, vehicleUpdate, ttl);
        this.vehicleUpdateListeners.forEach(l => l(vehicleUpdate));
        return true;
    }

    public async getTripUpdates(id?: Id): Promise<ReadonlyMap<string, TripUpdate>> {
        if (id == null) {
            return this.tripUpdates;
        }

        const db = this.opts.getDatabase();
        const routeIds = await getRouteIds(db, id);
        if (routeIds.length === 0) {
            log.warn(`No route identifiers found for identifier ${id}`);
        }

        const tripIds = await getTripIds(db, id);
        if (tripIds.length === 0) {
            log.warn(`No trip identifiers found for identifier ${id}`);
        }

        return new Map([...this.tripUpdates.entries()]
            .filter(e => {
                const { route_id, trip_id } = e[1].trip;
                if (route_id && routeIds.includes(route_id)) {
                    return true;
                }
                if (trip_id && tripIds.includes(trip_id)) {
                    return true;
                }
                return false;
            }),
        );
    }

    public async getVehicleUpdates(id?: Id): Promise<ReadonlyMap<string, VehiclePosition>> {
        if (id == null) {
            return this.vehicleUpdates;
        }

        const db = this.opts.getDatabase();
        const routeIds = await getRouteIds(db, id);
        if (routeIds.length === 0) {
            log.warn(`No route identifiers found for identifier ${id}`);
        }

        const tripIds = await getTripIds(db, id);
        if (tripIds.length === 0) {
            log.warn(`No trip identifiers found for identifier ${id}`);
        }

        return new Map([...this.vehicleUpdates.entries()]
            .filter(e => {
                const { route_id, trip_id } = e[1].trip ?? {};
                if (route_id && routeIds.includes(route_id)) {
                    return true;
                }
                if (trip_id && tripIds.includes(trip_id)) {
                    return true;
                }
                return false;
            }),
        );
    }

    public registerTripUpdateListener(listener: TripUpdateListener): void {
        this.tripUpdateListeners.add(listener);
    }

    public registerVehicleUpdateListener(listener: VehicleUpdateListener): void {
        this.vehicleUpdateListeners.add(listener);
    }
}
