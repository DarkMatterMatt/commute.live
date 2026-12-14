import fetch, { type Response } from "node-fetch";
import { QueueingRateLimiter } from "~/helpers";

export type QueryApi = (url: string) => Promise<Response>;

/**
 * Creates a rate-limited client for the Auckland Transport API.
 */
export function createApiClient(apiKey: string): QueryApi {
    const limiter = new QueueingRateLimiter({ triggerThreshold: 5, requestsPerSecond: 9 });

    return async url => {
        // wait for our turn
        await limiter.queue();

        return fetch(url, { headers: { "Ocp-Apim-Subscription-Key": apiKey } });
    };
}
