import { describe, expect, it } from "vitest";
import { getNewColor, shouldUseLightText, SUGGESTED_COLORS } from "../colours";

describe("getNewColor", () => {
    it("returns the first suggested colour that isn't used yet", () => {
        const color = getNewColor([SUGGESTED_COLORS[0], SUGGESTED_COLORS[2]]);

        expect(color).toBe(SUGGESTED_COLORS[1]);
    });

    it("returns the first suggested colour when every one is used", () => {
        const color = getNewColor([...SUGGESTED_COLORS, "#123456"]);

        expect(color).toBe(SUGGESTED_COLORS[0]);
    });
});

describe("shouldUseLightText", () => {
    it("uses light text on dark colours", () => {
        expect(shouldUseLightText("#000000")).toBe(true);
        expect(shouldUseLightText("#5555FF")).toBe(true);
    });

    it("uses dark text on light colours", () => {
        expect(shouldUseLightText("#FFFFFF")).toBe(false);
        expect(shouldUseLightText("#FFFF00")).toBe(false);
    });

    it("switches to dark text just above a brightness of 186", () => {
        expect(shouldUseLightText("#BABABA")).toBe(true);
        expect(shouldUseLightText("#BBBBBB")).toBe(false);
    });
});
