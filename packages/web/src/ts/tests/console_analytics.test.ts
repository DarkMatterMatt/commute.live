import { describe, expect, it, vi } from "vitest";
import { ConsoleAnalytics } from "../console_analytics";

describe("ConsoleAnalytics", () => {
    it("logs events to the console", () => {
        const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

        new ConsoleAnalytics().captureEvent("route_added", { routeId: "NX1" });

        expect(log).toHaveBeenCalledExactlyOnceWith("Analytics event:", "route_added", { routeId: "NX1" });
        log.mockRestore();
    });
});
