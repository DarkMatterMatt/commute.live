import { afterEach, describe, expect, it, vi } from "vitest";
import { PostHogAnalytics, type PostHogClient } from "../posthog_analytics";

class FakePostHog implements PostHogClient {
    public readonly init = vi.fn<PostHogClient["init"]>();

    public readonly capture = vi.fn<PostHogClient["capture"]>();
}

function flushPromises(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve));
}

describe("PostHogAnalytics", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("sends events captured before PostHog loads once it has loaded", async () => {
        const posthog = new FakePostHog();
        const { promise, resolve } = Promise.withResolvers<PostHogClient>();
        const analytics = new PostHogAnalytics({
            key: "phc_test",
            host: "https://posthog.example.com",
            loadPostHog: () => promise,
        });

        analytics.captureEvent("route_added", { routeId: "NX1" });
        await flushPromises();
        expect(posthog.capture).not.toHaveBeenCalled();

        resolve(posthog);
        await flushPromises();

        expect(posthog.capture).toHaveBeenCalledExactlyOnceWith("route_added", { routeId: "NX1" });
    });

    it("initialises PostHog with the key and host", async () => {
        const posthog = new FakePostHog();
        new PostHogAnalytics({
            key: "phc_test",
            host: "https://posthog.example.com",
            loadPostHog: () => Promise.resolve(posthog),
        });

        await flushPromises();

        expect(posthog.init).toHaveBeenCalledExactlyOnceWith("phc_test", expect.objectContaining({
            api_host: "https://posthog.example.com",
        }));
    });

    it("drops events when the PostHog chunk fails to load", async () => {
        const error = new TypeError("Failed to fetch dynamically imported module");
        const loadPostHog = vi.fn(() => Promise.reject(error));
        const analytics = new PostHogAnalytics({
            key: "phc_test",
            host: "https://posthog.example.com",
            loadPostHog,
        });

        // fails with an unhandled rejection if the error isn't swallowed
        analytics.captureEvent("route_added", { routeId: "NX1" });
        await flushPromises();

        expect(loadPostHog).toHaveBeenCalledOnce();
    });

    it("reports an error from initialising PostHog and drops events", async () => {
        const reportError = vi.fn<typeof globalThis.reportError>();
        vi.stubGlobal("reportError", reportError);
        const error = new Error("init failed");
        const posthog = new FakePostHog();
        posthog.init.mockImplementation(() => {
            throw error;
        });
        const analytics = new PostHogAnalytics({
            key: "phc_test",
            host: "https://posthog.example.com",
            loadPostHog: () => Promise.resolve(posthog),
        });

        analytics.captureEvent("route_added", { routeId: "NX1" });
        await flushPromises();

        expect(reportError).toHaveBeenCalledExactlyOnceWith(error);
        expect(posthog.capture).not.toHaveBeenCalled();
    });
});
