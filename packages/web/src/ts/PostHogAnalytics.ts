import type { PostHog } from "posthog-js";
import type { Analytics, EventProperties } from "./Analytics";

interface PostHogAnalyticsOpts {
    key: string;
    host: string;
    loadPostHog: () => Promise<PostHog>;
}

/**
 * Sends page views, interactions and product events to PostHog.
 */
export class PostHogAnalytics implements Analytics {
    /**
     * Resolves to PostHog once it has loaded, or to undefined if it failed to load.
     */
    private readonly posthogLoaded: Promise<PostHog | undefined>;

    public constructor(
        private readonly opts: PostHogAnalyticsOpts,
    ) {
        this.posthogLoaded = this.load();
    }

    /**
     * Records a product event in PostHog, once it has loaded.
     */
    public captureEvent(event: string, properties: EventProperties): void {
        void this.posthogLoaded.then(posthog => posthog?.capture(event, properties));
    }

    private load(): Promise<PostHog | undefined> {
        const { key, host } = this.opts;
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
