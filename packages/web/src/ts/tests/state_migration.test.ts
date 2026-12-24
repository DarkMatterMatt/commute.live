import { describe, expect, it } from "vitest";
import { migrateState } from "../state_migration";

const AUCKLAND_MAP = [-36.8484, 174.7633, 13];

describe("migrateState", () => {
    it("returns current state unchanged", () => {
        const state = {
            version: 4,
            routes: [["NZL_WLG|1", true, "#E67C13"]],
            settings: { currentRegion: "NZL_WLG", darkMode: true },
            map: [-41.2865, 174.7762, 12],
        };

        expect(migrateState(structuredClone(state))).toEqual(state);
    });

    it("returns null when there is no saved state", () => {
        expect(migrateState({})).toBeNull();
    });

    it("upgrades version 1 routes, which have a type and short name", () => {
        const v1 = {
            version: 1,
            routes: [["bus", "25B", true, "#9400D3"], ["train", "WEST", false, "#E67C13"]],
        };

        expect(migrateState(v1)).toEqual({
            version: 4,
            routes: [["NZL_AKL|25B", true, "#9400D3"], ["NZL_AKL|WEST", false, "#E67C13"]],
            settings: { currentRegion: "SMART" },
            map: AUCKLAND_MAP,
        });
    });

    it("upgrades version 2 routes, which have a short name", () => {
        const v2 = {
            version: 2,
            routes: [["25B", true, "#9400D3"]],
            settings: { darkMode: true },
        };

        expect(migrateState(v2)).toEqual({
            version: 4,
            routes: [["NZL_AKL|25B", true, "#9400D3"]],
            settings: { darkMode: true, currentRegion: "SMART" },
            map: AUCKLAND_MAP,
        });
    });

    it("adds the Auckland map position to version 3 state", () => {
        const v3 = {
            version: 3,
            routes: [["NZL_AKL|25B-202", false, "#9400D3"]],
            settings: { darkMode: false },
        };

        expect(migrateState(v3)).toEqual({
            version: 4,
            routes: [["NZL_AKL|25B-202", false, "#9400D3"]],
            settings: { darkMode: false, currentRegion: "SMART" },
            map: AUCKLAND_MAP,
        });
    });
});
