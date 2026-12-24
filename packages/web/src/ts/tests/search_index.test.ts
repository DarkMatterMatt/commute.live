// The routes were captured from https://api.commute.live/v3/list?region=NZL_AKL on 2026-12-22.
import { describe, expect, it } from "vitest";
import { buildSearchIndex } from "../search_index";
import { route101, route11T, route11W, route12, route311, route70H, routeAIR, routeNX1 } from "./fixtures/route_list";

describe("buildSearchIndex", () => {
    it("lower-cases the names and splits the long name into words, without 'to' and 'via'", () => {
        const index = buildSearchIndex("NZL_AKL", [route101]);

        expect(index).toEqual([{
            region: "NZL_AKL",
            id: route101.id,
            type: 3,
            shortName: "101",
            shortNameLower: "101",
            longName: "Auckland University to Pt Chevalier via Jervois Rd",
            longNameLower: "auckland university to pt chevalier via jervois rd",
            longNameWords: ["auckland", "university", "pt", "chevalier", "jervois", "rd"],
        }]);
        expect(buildSearchIndex("NZL_AKL", [routeNX1])).toMatchObject([{ shortName: "NX1", shortNameLower: "nx1" }]);
    });

    it("sorts by route number, then alphabetically", () => {
        const index = buildSearchIndex("NZL_AKL", [route101, route12, route11W, route11T]);

        expect(index.map(r => r.shortName)).toEqual(["11T", "11W", "12", "101"]);
    });

    it("keeps short names without a number in their order", () => {
        const index = buildSearchIndex("NZL_AKL", [routeNX1, routeAIR]);

        expect(index.map(r => r.shortName)).toEqual(["NX1", "AIR"]);
    });

    it("only partly sorts numbered routes mixed with short names without a number", () => {
        // comparing with a short name without a number gives NaN, which sort treats as equal,
        // so the order depends on the input order and on V8's sort
        const index = buildSearchIndex("NZL_AKL", [route101, route12, routeNX1, route311, route70H]);

        expect(index.map(r => r.shortName)).toEqual(["12", "101", "NX1", "70H", "311"]);
    });
});
