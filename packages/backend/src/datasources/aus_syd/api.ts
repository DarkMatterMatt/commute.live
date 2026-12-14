import fetch, { type Response } from "node-fetch";
import { QueueingRateLimiter } from "~/helpers";

export type QueryApi = (url: string, headers?: Record<string, string>) => Promise<Response>;

/**
 * Creates a rate-limited client for the NSW Open Data Hub.
 */
export function createApiClient(apiKey: string): QueryApi {
    const limiter = new QueueingRateLimiter({ triggerThreshold: 2, requestsPerSecond: 2.4 });

    return async (url, headers) => {
        // wait for our turn
        await limiter.queue();

        return fetch(url, { headers: { ...headers, Authorization: `apikey ${apiKey}` } });
    };
}
