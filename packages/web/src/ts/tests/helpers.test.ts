import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { afterRepaint, isEmptyObject, normalizeLng, queue } from "../helpers";

describe("isEmptyObject", () => {
    it("is true for a plain object without keys", () => {
        expect(isEmptyObject({})).toBe(true);
    });

    it("is false for an object with keys", () => {
        expect(isEmptyObject({ version: 4 })).toBe(false);
    });

    it("is false for other kinds of object without keys", () => {
        class Empty {}

        expect(isEmptyObject(new Map())).toBe(false);
        expect(isEmptyObject(new Empty())).toBe(false);
    });
});

describe("deferred calls", () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["setTimeout", "requestAnimationFrame"] });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("queue calls the function later with the arguments", () => {
        const cb = vi.fn();

        queue(cb, "a", 1);
        expect(cb).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1);
        expect(cb).toHaveBeenCalledExactlyOnceWith("a", 1);
    });

    it("afterRepaint waits for two animation frames", () => {
        const cb = vi.fn();

        afterRepaint(cb, "a", 1);
        vi.advanceTimersToNextFrame();
        expect(cb).not.toHaveBeenCalled();

        vi.advanceTimersToNextFrame();
        expect(cb).toHaveBeenCalledExactlyOnceWith("a", 1);
    });
});

describe("normalizeLng", () => {
    it("moves a longitude across the antimeridian when the reference is on the other side", () => {
        expect(normalizeLng(174.75, -179)).toBeCloseTo(-185.25);
    });

    it("keeps a longitude that is already nearest", () => {
        expect(normalizeLng(174.75, 179)).toBe(174.75);
    });
});
