import { describe, expect, it } from "vitest";
import Route from "../route";

describe("Route.getLongName", () => {
    it("takes the first name alphabetically when both directions have one", () => {
        expect(Route.getLongName(["Britomart to Albany", "Albany to Britomart"])).toBe("Albany to Britomart");
    });

    it("takes whichever name is present", () => {
        expect(Route.getLongName([null, "Albany to Britomart"])).toBe("Albany to Britomart");
        expect(Route.getLongName(["Britomart to Albany", null])).toBe("Britomart to Albany");
    });

    it("throws when neither direction has a name", () => {
        expect(() => Route.getLongName([null, null])).toThrow("No longNames provided");
    });
});
