import type { JSONSerializable } from "@commutelive/common";
import WebSocket from "ws";
import { RollingAverageByTime } from "~/helpers";
import type { Logger } from "~/log";
import type { FeedEntity, TripUpdate, VehiclePosition } from "~/types";
import type { QueryApi } from "./api";
import { type AucklandTransportData, fixTripUpdate, fixVehiclePosition } from "./realtime_websocket";

interface RealtimePollerOpts {
    url: string;
    queryApi: QueryApi;
    now: () => number;
    getWebSocketReadyState: () => number;
    addTripUpdate: (tripUpdate: TripUpdate) => boolean;
    addVehicleUpdate: (vehicleUpdate: VehiclePosition) => boolean;
    logger: Logger;
}

export class RealtimePoller {
    private readonly recentTripUpdatesAverageAge = new RollingAverageByTime(2 * 60 * 1000, this.opts.now);
    private readonly recentVehiclePositionsAverageAge = new RollingAverageByTime(2 * 60 * 1000, this.opts.now);
    private updateInProgress = false;
    private lastSuccessfulUpdate = 0;

    public constructor(
        private readonly opts: RealtimePollerOpts,
    ) {}

    private shouldPoll(): boolean {
        if (this.opts.getWebSocketReadyState() !== WebSocket.OPEN) {
            return true;
        }

        // NZ time is +12 or +13
        // run between 7am and 7pm, ±30 minutes depending on daylight saving
        const tz = 12.5;
        const earliest = 7;
        const latest = 19;

        const now = new Date(this.opts.now());
        const adjustedHour = (now.getUTCHours() + (now.getUTCMinutes() / 60) + tz) % 24;
        return earliest <= adjustedHour && adjustedHour <= latest;
    }

    public async getStatus(): Promise<JSONSerializable> {
        return {
            lastSuccessfulUpdate: this.lastSuccessfulUpdate,
            shouldPoll: this.shouldPoll(),
            recentTripUpdatesAverageAge: this.recentTripUpdatesAverageAge.getAverage(),
            recentVehiclePositionsAverageAge: this.recentVehiclePositionsAverageAge.getAverage(),
        };
    }

    private async queryRealtime<T>(url: string): Promise<T> {
        const res = await this.opts.queryApi(url);
        if (res.status !== 200) {
            throw new Error(`Got status ${res.status} from ${url}`);
        }
        try {
            const json = (await res.json() as {
                status: string;
                response: {
                    entity: T;
                };
            });
            return json.response.entity;
        }
        catch (err) {
            throw new Error(`Got an invalid response from ${url}`, { cause: err });
        }
    }

    public async checkForRealtimeUpdate(): Promise<boolean> {
        if (!this.shouldPoll()) {
            return false;
        }
        if (this.updateInProgress) {
            return false;
        }
        if (this.lastSuccessfulUpdate > this.opts.now() - (18 * 1000)) {
            // don't poll more than once every 18 seconds
            return false;
        }
        this.updateInProgress = true;

        try {
            const updates = await this.queryRealtime<AucklandTransportData<FeedEntity>[]>(this.opts.url);
            if (updates.length === 0) {
                return false;
            }

            // received updates
            for (const update of updates) {
                this.onMessage(update);
            }
            this.lastSuccessfulUpdate = this.opts.now();
            return true;
        }
        catch (err) {
            this.opts.logger.error("Error looking for realtime updates", err);
            return false;
        }
        finally {
            this.updateInProgress = false;
        }
    }

    /**
     * Received a message.
     */
    private onMessage(data: AucklandTransportData<FeedEntity>): void {
        // NOTE: AT sometimes incorrectly uses camelCase keys, string timestamps, and string enums

        const { id: _id, vehicle, alert: _alert } = data;
        const trip_update = data.trip_update ?? data.tripUpdate;

        if (trip_update != null) {
            const tu = fixTripUpdate(trip_update);
            if (this.opts.addTripUpdate(tu) && tu.timestamp != null) {
                this.recentTripUpdatesAverageAge.add(this.opts.now() - (tu.timestamp * 1000));
            }
            return;
        }

        if (vehicle != null) {
            const vp = fixVehiclePosition(vehicle);
            if (this.opts.addVehicleUpdate(vp) && vp.timestamp != null) {
                this.recentVehiclePositionsAverageAge.add(this.opts.now() - (vp.timestamp * 1000));
            }
            return;
        }
    }
}
