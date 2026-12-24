import { describe, expect, it, vi } from "vitest";
import { PostHogAnalytics, type PostHogClient } from "../posthog_analytics";

class FakePostHog implements PostHogClient {
    public readonly init = vi.fn<PostHogClient["init"]>();

    public readonly capture = vi.fn<PostHogClient["capture"]>();
}

function flushPromises(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve));
}

describe("PostHogAnalytics", () => {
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
        const error = new Error("Loading chunk 123 failed.");
        error.name = "ChunkLoadError";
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
});
