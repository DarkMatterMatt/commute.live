import { describe, expect, it } from "vitest";
import { toSimpleType } from "../transit_types";

const RAIL = 2;
const BUS = 3;
const FERRY = 4;

describe("toSimpleType", () => {
    it.each([
        [0, RAIL], // tram
        [1, RAIL], // subway
        [2, RAIL],
        [3, BUS],
        [4, FERRY],
        [5, RAIL], // cable tram
        [11, BUS], // trolleybus
        [12, RAIL], // monorail
    ])("maps basic route type %i to %i", (transitType, expected) => {
        expect(toSimpleType(transitType)).toBe(expected);
    });

    it.each([
        [109, RAIL], // suburban railway
        [202, BUS], // national coach
        [401, RAIL], // metro
        [700, BUS], // bus service
        [712, BUS], // school bus
        [800, BUS], // trolleybus
        [900, RAIL], // tram
        [1200, FERRY], // ferry
    ])("maps extended route type %i to %i", (transitType, expected) => {
        expect(toSimpleType(transitType)).toBe(expected);
    });

    it("throws for an unknown route type", () => {
        expect(() => toSimpleType(300)).toThrow("Unknown transit type: 300");
    });
});
