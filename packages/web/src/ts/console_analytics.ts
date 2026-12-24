import type { Analytics, EventProperties } from "./analytics";

/**
 * Logs product events to the console, for builds without PostHog.
 */
export class ConsoleAnalytics implements Analytics {
    public captureEvent(event: string, properties: EventProperties): void {
        console.log("Analytics event:", event, properties);
    }
}
