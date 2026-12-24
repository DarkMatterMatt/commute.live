export type EventProperties = Record<string, string | number | boolean | undefined>;

/**
 * Records product events, such as a user adding a route.
 */
export interface Analytics {
    captureEvent(event: string, properties: EventProperties): void;
}
