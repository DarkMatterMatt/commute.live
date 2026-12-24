import type { Id } from "@commutelive/common";
import { isEmptyObject } from "./helpers";
import type { SettingsType } from "./settings";

export const STATE_VERSION = 4;

export interface ParsedState {
    version: number;

    /** routes: array of [routeId, active, color] */
    routes: [routeId: Id, active: boolean, color: string][];

    /** map of <settingName, value> */
    settings: SettingsType;

    /** map settings, array of [lat, lng, zoom] */
    map: [lat: number, lng: number, zoom: number];
}

/**
 * Upgrade saved state to the current version. Modifies `data`.
 * @returns null if there is no saved state
 */
export function migrateState(data: Record<string, any>): ParsedState | null {
    const version = data.version as number;

    if (version === STATE_VERSION) {
        return data as ParsedState;
    }

    // on first load, show route 25B and 70
    if (isEmptyObject(data)) {
        return null;
    }

    if (version < 2) {
        // remove type from route
        (data.routes as [string, string, boolean, string][]).forEach(r => r.splice(0, 1));
        data.settings = {};
    }

    if (version < 3) {
        // convert shortName to routeId
        data.routes = (data.routes as [string, boolean, string][])
            .map(r => [`NZL_AKL|${r[0]}` as Id, ...r.slice(1)]);
    }

    if (version < 4) {
        // add NZL_AKL map settings
        data.map = [-36.8484, 174.7633, 13];
        data.settings.currentRegion = "SMART";
    }

    return {
        version: STATE_VERSION,
        routes: data.routes,
        settings: data.settings,
        map: data.map,
    };
}
