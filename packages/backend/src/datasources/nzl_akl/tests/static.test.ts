import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Response } from "node-fetch";
import type { QueryApi } from "../api";
import { makeId } from "../id";
import { StaticData } from "../static";
import { getRoutesSummary } from "../static_queries";

const GTFS_URL = "https://gtfs.at.govt.nz/gtfs.zip";

const STATIC_API_URL = "https://api.at.govt.nz/gtfs/v3";

// gtfs_route_997.zip holds all 13 real trips of route 997 from this feed: eleven regular trips, and
// one AM and one PM school trip whose headsigns are longer but which run only on school days
const LAST_MODIFIED = "Thu, 17 Dec 2026 09:59:38 GMT";

function aGtfsResponse(): Response {
    const zip = readFileSync(new URL("./fixtures/gtfs_route_997.zip", import.meta.url));
    const headers = { "Last-Modified": LAST_MODIFIED };
    return new Response(zip, { status: 200, headers });
}

function aNotModifiedResponse(): Response {
    return new Response(null, { status: 304 });
}

function aFixtureResponse(fixture: string): Response {
    const json = readFileSync(new URL(`./fixtures/${fixture}`, import.meta.url));
    return new Response(json, { status: 200 });
}

// the API returns no extra routes, so only the GTFS feed is imported
const queryApi: QueryApi = async () => new Response(JSON.stringify({ data: [] }), { status: 200 });

describe("StaticData.checkForStaticUpdate", () => {
    let cacheDir: string;
    let staticData: StaticData | undefined;

    beforeEach(async () => {
        cacheDir = await mkdtemp(path.join(tmpdir(), "commutelive-nzl-akl-static-"));
    });

    afterEach(async () => {
        staticData?.close();
        await rm(cacheDir, { recursive: true, force: true });
    });

    it("imports the GTFS feed and names each route after the headsign of its most frequent trips", async () => {
        staticData = new StaticData({
            cacheDir,
            fetchGtfs: async () => aGtfsResponse(),
            gtfsUrl: GTFS_URL,
            queryApi,
            sleep: () => new Promise(() => {}),
            staticApiUrl: STATIC_API_URL,
        });

        const updated = await staticData.checkForStaticUpdate();

        expect(updated).toBe(true);
        const expected997 = {
            id: makeId("997"),
            longNames: ["Warkworth to Omaha via Matakana And Pt Wells", null],
            shapeIds: ["1331-99701-5e4b2cc6", null],
            shortName: "997",
            type: 3,
        };
        expect(await getRoutesSummary(staticData.getDatabase())).toEqual([expected997]);
    });

    it("adds school routes that are in the API but not the GTFS feed", async () => {
        // real API responses, trimmed to route 997 and school route S060-203
        const fixturesByUrl = new Map([
            [`${STATIC_API_URL}/routes`, "api_routes.json"],
            [`${STATIC_API_URL}/routes/S060-203/trips`, "api_route_S060-203_trips.json"],
        ]);
        const snapshotApi: QueryApi = async url => {
            const fixture = fixturesByUrl.get(url);
            return fixture == null ? new Response(null, { status: 404 }) : aFixtureResponse(fixture);
        };
        staticData = new StaticData({
            cacheDir,
            fetchGtfs: async () => aGtfsResponse(),
            gtfsUrl: GTFS_URL,
            queryApi: snapshotApi,
            sleep: () => new Promise(() => {}),
            staticApiUrl: STATIC_API_URL,
        });

        await staticData.checkForStaticUpdate();

        const expected060 = {
            id: makeId("060"),
            longNames: ["Meadowood to Albany Schools", "Albany Junior High to Meadowood"],
            shapeIds: ["99-06057-7066facf", "99-06062-ed09cbbe"],
            shortName: "060",
            type: 712,
        };
        expect(await getRoutesSummary(staticData.getDatabase())).toContainEqual(expected060);
    });

    it("asks for changes since the last import and skips an unchanged feed", async () => {
        const requests: { url: string, headers: Record<string, string> }[] = [];
        const responses = [aGtfsResponse(), aNotModifiedResponse()];
        staticData = new StaticData({
            cacheDir,
            fetchGtfs: async (url, headers) => {
                requests.push({ url, headers });
                return responses[requests.length - 1] ?? aNotModifiedResponse();
            },
            gtfsUrl: GTFS_URL,
            queryApi,
            sleep: () => new Promise(() => {}),
            staticApiUrl: STATIC_API_URL,
        });
        await staticData.checkForStaticUpdate();

        const updated = await staticData.checkForStaticUpdate();

        expect(updated).toBe(false);
        expect(requests).toEqual([
            { url: GTFS_URL, headers: { "If-Modified-Since": new Date(0).toUTCString() } },
            { url: GTFS_URL, headers: { "If-Modified-Since": LAST_MODIFIED } },
        ]);
    });
});
