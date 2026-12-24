import type { PostHog, PostHogConfig } from "posthog-js";
import type { Analytics, EventProperties } from "./analytics";

/**
 * The parts of PostHog that are used here.
 */
export interface PostHogClient {
    init: (token: string, config: Partial<PostHogConfig>) => void;
    capture: PostHog["capture"];
}

interface PostHogAnalyticsOpts {
    key: string;
    host: string;
    loadPostHog: () => Promise<PostHogClient>;
}

/**
 * Sends page views, interactions and product events to PostHog.
 */
export class PostHogAnalytics implements Analytics {
    /**
     * Resolves to PostHog once it has loaded, or to undefined if it failed to load.
     */
    private readonly posthogLoaded: Promise<PostHogClient | undefined>;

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

    private load(): Promise<PostHogClient | undefined> {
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
        }, (err: unknown) => {
            // analytics is optional, so ignore the browser failing to fetch PostHog, e.g. offline
            if (err instanceof TypeError) {
                return undefined;
            }
            throw err;
        });

        return loading.catch((err: unknown) => {
            // any other error is a bug, so report it, and leave analytics off rather than fail
            reportError(err);
            return undefined;
        });
    }
}
