// Fixtures were captured from https://api.commute.live/v3/ on 2026-12-22.
import { describe, expect, it } from "vitest";
import Api, { NetworkError } from "../api";
import { FakeWebSocket } from "./fakes/websocket";
import { listErrorResponse, regionsResponse, routesResponse, toId } from "./fixtures/api";
import { hiddenRegionsResponse, ipLocationErrorResponse, unknownRouteResponse } from "./fixtures/api_queries";

/**
 * Responds to every request with the same body, and records the requested URLs.
 */
function fakeFetch(body: string, status = 200) {
    const urls: string[] = [];
    const fetch = async (input: RequestInfo | URL): Promise<Response> => {
        urls.push(new Request(input).url);
        return new Response(body, { status });
    };
    return { fetch, urls };
}

/**
 * Responds with the JSON body for each URL, or a 404 for other URLs, and records requested URLs.
 */
function fakeApiFetch(bodies: Record<string, object>) {
    const urls: string[] = [];
    const fetch = async (input: RequestInfo | URL): Promise<Response> => {
        const { url } = new Request(input);
        urls.push(url);
        const body = bodies[url];
        return body == null ? new Response("Not Found", { status: 404 }) : new Response(JSON.stringify(body));
    };
    return { fetch, urls };
}

const route70 = toId("NZL_AKL|70");

function createApi(fetch: typeof globalThis.fetch): Api {
    return new Api({
        apiUrl: "https://api.example.com/",
        wsUrl: "wss://api.example.com/",
        fetch,
        createWebSocket: url => new FakeWebSocket(url),
    });
}

describe("Api", () => {
    it("returns the parsed response", async () => {
        const { fetch, urls } = fakeFetch(JSON.stringify(regionsResponse));
        const api = createApi(fetch);

        const regions = await api.queryRegions();

        expect(regions).toEqual(regionsResponse.regions);
        expect(urls).toEqual(["https://api.example.com/regions?fields=&regions="]);
    });

    it("throws a NetworkError when the request fails", async () => {
        const api = createApi(() => Promise.reject(new TypeError("Failed to fetch")));

        await expect(api.queryRegions()).rejects.toBeInstanceOf(NetworkError);
    });

    it("reports the HTTP status when the response isn't JSON", async () => {
        const { fetch } = fakeFetch("<html>Bad Gateway</html>", 502);
        const api = createApi(fetch);

        await expect(api.queryRegions()).rejects.toThrow("HTTP 502");
    });

    it("throws when the API reports an error", async () => {
        const { fetch } = fakeFetch(JSON.stringify(listErrorResponse));
        const api = createApi(fetch);

        await expect(api.listRoutes("NZL_NOPE")).rejects.toThrow("Failed querying API: list?region=NZL_NOPE");
    });

    it("fetches a repeated query once", async () => {
        const { fetch, urls } = fakeFetch(JSON.stringify(routesResponse));
        const api = createApi(fetch);

        await api.queryRoute(route70, ["shortName"]);
        const route = await api.queryRoute(route70, ["shortName"]);

        expect(route.shortName).toBe("70");
        expect(urls).toHaveLength(1);
    });

    it("fetches vehicles every time", async () => {
        const { fetch, urls } = fakeFetch(JSON.stringify(routesResponse));
        const api = createApi(fetch);

        await api.queryRoute(route70, ["shortName", "vehicles"]);
        await api.queryRoute(route70, ["shortName", "vehicles"]);

        expect(urls).toHaveLength(2);
    });

    describe("queries", () => {
        const allRegionsUrl = "https://api.example.com/regions?fields=&regions=";

        it("returns only the requested regions", async () => {
            // production lists only one region, so this adds the hidden one
            const bothRegions = [...regionsResponse.regions, ...hiddenRegionsResponse.regions];
            const { fetch, urls } = fakeApiFetch({ [allRegionsUrl]: { ...regionsResponse, regions: bothRegions } });
            const api = createApi(fetch);

            const regions = await api.queryRegions(["NZL_AKL"]);

            expect(regions).toEqual(regionsResponse.regions);
            expect(urls).toEqual([allRegionsUrl]);
        });

        it("fetches regions missing from the full list separately", async () => {
            const { fetch, urls } = fakeApiFetch({
                [allRegionsUrl]: regionsResponse,
                "https://api.example.com/regions?fields=&regions=FAKE_NZL_AKL": hiddenRegionsResponse,
            });
            const api = createApi(fetch);

            const regions = await api.queryRegions(["FAKE_NZL_AKL", "NZL_AKL"]);

            expect(regions).toEqual([...regionsResponse.regions, ...hiddenRegionsResponse.regions]);
            expect(urls).toHaveLength(2);
        });

        it("throws for an unknown region", async () => {
            const { fetch } = fakeApiFetch({ [allRegionsUrl]: regionsResponse });
            const api = createApi(fetch);

            await expect(api.queryRegion("USA_NYC")).rejects.toThrow("Region not found: USA_NYC");
        });

        it("returns no location when the API can't locate the IP address", async () => {
            const { fetch } = fakeApiFetch({ "https://api.example.com/iplocation": ipLocationErrorResponse });
            const api = createApi(fetch);

            expect(await api.queryIpLocation()).toBeNull();
        });

        it("throws when the route isn't found", async () => {
            const { fetch } = fakeApiFetch({
                "https://api.example.com/routes?fields=shortName&routeIds=NZL_AKL%7CNOPE": unknownRouteResponse,
            });
            const api = createApi(fetch);

            await expect(api.queryRoute(toId("NZL_AKL|NOPE"), ["shortName"])).rejects.toThrow("Route not found");
        });
    });
});
