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
    import("posthog-js")
        .then(({ default: posthog }) => posthog.init(key, {
            api_host: host,
            defaults: "2026-08-30",
            person_profiles: "identified_only",
            // errors go to Sentry, and we don't use recordings or surveys
            capture_exceptions: false,
            disable_session_recording: true,
            disable_surveys: true,
        }))
        .catch(err => {
            // analytics is optional, so ignore the chunk failing to load, e.g. while offline
            if (!(err instanceof Error && err.name === "ChunkLoadError")) {
                throw err;
            }
        });
}

initAnalytics();
