// The routes were captured from https://api.commute.live/v3/list?region=NZL_AKL on 2026-12-22,
// and converted to search routes the way Search.load builds them.
import { describe, expect, it } from "vitest";
import { rankRoutes } from "../rank_routes";
import type { SearchRoute } from "../types";
import { searchRoutes } from "./fixtures/search_routes";

const options = { isActive: () => false, showSchoolBuses: false };

// the reverse of the order they're ranked in
const reversedRoutes = [...searchRoutes].reverse();

const shortNames = (routes: SearchRoute[]) => routes.map(r => r.shortName);

describe("rankRoutes", () => {
    it("ranks an exact short name, then a short name prefix, then a long name match", () => {
        const ranked = rankRoutes(reversedRoutes, "14", options);

        expect(shortNames(ranked)).toEqual(["14", "143", "MTAR"]);
    });

    it("ranks a word starting with the query above a word containing it", () => {
        const ranked = rankRoutes(reversedRoutes, "riv", options);

        expect(shortNames(ranked)).toEqual(["126", "324"]);
    });

    it("leaves out active routes and routes that don't match", () => {
        const ranked = rankRoutes(searchRoutes, "riv", { ...options, isActive: r => r.shortName === "126" });

        expect(shortNames(ranked)).toEqual(["324"]);
    });

    it("leaves out school buses unless they are shown", () => {
        const hidden = rankRoutes(searchRoutes, "bel", options);
        const shown = rankRoutes(searchRoutes, "bel", { ...options, showSchoolBuses: true });

        expect(shortNames(hidden)).toEqual(["805"]);
        expect(shortNames(shown)).toEqual(["805", "081"]);
    });
});
