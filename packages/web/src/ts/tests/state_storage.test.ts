import { Preconditions } from "@commutelive/common";
import { compressToEncodedURIComponent } from "lz-string";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { migrateState, type ParsedState } from "../state_migration";
import { isDarkMode, readState, writeState } from "../state_storage";

/** The share link state from test/snapshot.mjs. */
const SHARE_LINK_STATE = {
    version: 4,
    routes: [
        ["FAKE_NZL_AKL|OUT", true, "#E67C13"],
        ["FAKE_NZL_AKL|138", true, "#E94537"],
        ["FAKE_NZL_AKL|GULF", true, "#5555FF"],
        ["FAKE_NZL_AKL|25B", true, "#9400D3"],
        ["FAKE_NZL_AKL|75", true, "#1DCE1D"],
    ],
    settings: {
        currentRegion: "FAKE_NZL_AKL",
        darkMode: true,
        showZoom: false,
        hideAbout: true,
        simpleMapFeatures: true,
    },
    map: [-36.864373, 174.766635, 13],
};

const SHARE_LINK_HASH = `#${compressToEncodedURIComponent(JSON.stringify(SHARE_LINK_STATE))}`;

const SAVED_STATE = {
    ...SHARE_LINK_STATE,
    routes: [["NZL_AKL|25B-202", true, "#9400D3"], ["NZL_AKL|70-202", false, "#E67C13"]],
};

function toParsedState(data: Record<string, unknown>): ParsedState {
    return Preconditions.checkExists(migrateState(structuredClone(data)));
}

describe("readState", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("reads a share link", () => {
        expect(readState(SHARE_LINK_HASH, () => undefined)).toEqual({ data: SHARE_LINK_STATE, source: "url" });
    });

    it("prefers the share link over saved state", () => {
        localStorage.setItem("state", JSON.stringify(SAVED_STATE));
        const getStorage = vi.fn(() => localStorage);

        expect(readState(SHARE_LINK_HASH, getStorage)).toEqual({ data: SHARE_LINK_STATE, source: "url" });
        expect(getStorage).not.toHaveBeenCalled();
    });

    it("reads saved state when the share link is invalid", () => {
        localStorage.setItem("state", JSON.stringify(SAVED_STATE));

        expect(readState("#not-a-share-link", () => localStorage)).toEqual({ data: SAVED_STATE, source: "saved" });
    });

    it("returns no data when nothing is stored", () => {
        expect(readState("", () => localStorage)).toEqual({ data: {}, source: undefined });
    });
});

describe("isDarkMode", () => {
    it("reads dark mode from the stored settings", () => {
        expect(isDarkMode(readState(SHARE_LINK_HASH, () => undefined))).toBe(true);
        expect(isDarkMode({ data: {}, source: undefined })).toBe(false);
    });
});

describe("writeState", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("writes a share link that can be read back", () => {
        const location = { hash: "" };

        writeState(toParsedState(SHARE_LINK_STATE), undefined, location);

        expect(readState(location.hash, () => undefined)).toEqual({ data: SHARE_LINK_STATE, source: "url" });
    });

    it("only keeps active routes in the share link", () => {
        const location = { hash: "" };

        writeState(toParsedState(SAVED_STATE), undefined, location);

        expect(readState(location.hash, () => undefined).data).toEqual({
            ...SAVED_STATE,
            routes: [["NZL_AKL|25B-202", true, "#9400D3"]],
        });
    });

    it("saves all routes to storage and clears the share link", () => {
        const location = { hash: SHARE_LINK_HASH };

        writeState(toParsedState(SAVED_STATE), localStorage, location);

        expect(location.hash).toBe("");
        expect(readState("", () => localStorage)).toEqual({ data: SAVED_STATE, source: "saved" });
    });
});
