import type { PostHog, Properties } from "posthog-js";

/**
 * Resolves to PostHog once it has loaded, or to undefined when analytics is off or failed to load.
 */
let posthogLoaded: Promise<PostHog | undefined> = Promise.resolve(undefined);

/**
 * Sends page views and interactions to PostHog, when the build has a project key and host.
 */
function initAnalytics(): void {
    const key = process.env.POSTHOG_KEY;
    const host = process.env.POSTHOG_HOST;
    if (!key || !host) {
        return;
    }

    // a separate chunk, so PostHog isn't part of the main bundle
    const loading = import("posthog-js").then(({ default: posthog }) => {
        posthog.init(key, {
            api_host: host,
            defaults: "2026-08-30",
            person_profiles: "identified_only",
            // errors go to Sentry, and we don't use recordings or surveys
            capture_exceptions: false,
            disable_session_recording: true,
            disable_surveys: true,
        });
        return posthog;
    });

    loading.catch(err => {
        // analytics is optional, so ignore the chunk failing to load, e.g. while offline
        if (!(err instanceof Error && err.name === "ChunkLoadError")) {
            throw err;
        }
    });
    posthogLoaded = loading.catch(() => undefined);
}

/**
 * Records a product event in PostHog, once it has loaded. Does nothing when analytics is off.
 */
export function captureEvent(event: string, properties: Properties): void {
    void posthogLoaded.then(posthog => posthog?.capture(event, properties));
}

initAnalytics();
