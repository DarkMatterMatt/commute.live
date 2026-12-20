import type { PostHog, Properties } from "posthog-js";

interface AnalyticsOpts {
    /** PostHog project key and API host. Analytics is off unless both are set. */
    key: string | undefined;
    host: string | undefined;
    loadPostHog: () => Promise<PostHog>;
}

/**
 * Sends page views, interactions and product events to PostHog.
 */
export class Analytics {
    /**
     * Resolves to PostHog once it has loaded, or to undefined when analytics is off or PostHog
     * failed to load.
     */
    private readonly posthogLoaded: Promise<PostHog | undefined>;

    public constructor(
        private readonly opts: AnalyticsOpts,
    ) {
        this.posthogLoaded = this.load();
    }

    /**
     * Records a product event in PostHog, once it has loaded. Does nothing when analytics is off.
     */
    public captureEvent(event: string, properties: Properties): void {
        void this.posthogLoaded.then(posthog => posthog?.capture(event, properties));
    }

    private load(): Promise<PostHog | undefined> {
        const { key, host } = this.opts;
        if (!key || !host) {
            return Promise.resolve(undefined);
        }

        const loading = this.opts.loadPostHog().then(posthog => {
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
        return loading.catch(() => undefined);
    }
}
