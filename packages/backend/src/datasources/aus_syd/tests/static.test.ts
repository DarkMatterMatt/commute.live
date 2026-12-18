import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Response } from "node-fetch";
import type { QueryApi } from "../api";
import { makeId } from "../id";
import { StaticData } from "../static";
import { getRoutesSummary } from "../static_queries";

const GTFS_URL = "https://api.transport.nsw.gov.au/v1/gtfs/schedule/lightrail/cbdandsoutheast";

// gtfs_lightrail_l2.zip holds three real L2 trips from this feed: one to Randwick, one to Circular
// Quay on a seven-week Monday to Thursday calendar, and a longer one-day trip to Town Hall
const LAST_MODIFIED = "Wed, 16 Dec 2026 12:25:42 GMT";

function aGtfsResponse(): Response {
    const zip = readFileSync(new URL("./fixtures/gtfs_lightrail_l2.zip", import.meta.url));
    const headers = { "Last-Modified": LAST_MODIFIED };
    return new Response(zip, { status: 200, headers });
}

function aNotModifiedResponse(): Response {
    return new Response(null, { status: 304 });
}

describe("StaticData.checkForStaticUpdate", () => {
    let cacheDir: string;
    let staticData: StaticData | undefined;

    beforeEach(async () => {
        cacheDir = await mkdtemp(path.join(tmpdir(), "commutelive-aus-syd-static-"));
    });

    afterEach(async () => {
        staticData?.close();
        await rm(cacheDir, { recursive: true, force: true });
    });

    it("imports the GTFS feed and picks each direction's shape from its most frequent trips", async () => {
        const queryApi: QueryApi = async () => aGtfsResponse();
        staticData = new StaticData({ cacheDir, gtfsUrl: GTFS_URL, queryApi, sleep: () => new Promise(() => {}) });

        const updated = await staticData.checkForStaticUpdate();

        expect(updated).toBe(true);
        const expectedL2 = {
            id: makeId(900, "L2"),
            longNames: ["Randwick Line", "Randwick Line"],
            shapeIds: ["15181", "15055"],
            shortName: "L2",
            type: 900,
        };
        expect(await getRoutesSummary(staticData.getDatabase())).toEqual([expectedL2]);
    });

    it("asks for changes since the last import and skips an unchanged feed", async () => {
        const requests: { url: string, headers: Record<string, string> | undefined }[] = [];
        const responses = [aGtfsResponse(), aNotModifiedResponse()];
        const queryApi: QueryApi = async (url, headers) => {
            requests.push({ url, headers });
            return responses[requests.length - 1] ?? aNotModifiedResponse();
        };
        staticData = new StaticData({ cacheDir, gtfsUrl: GTFS_URL, queryApi, sleep: () => new Promise(() => {}) });
        await staticData.checkForStaticUpdate();

        const updated = await staticData.checkForStaticUpdate();

        expect(updated).toBe(false);
        expect(requests).toEqual([
            { url: GTFS_URL, headers: { "If-Modified-Since": new Date(0).toUTCString() } },
            { url: GTFS_URL, headers: { "If-Modified-Since": LAST_MODIFIED } },
        ]);
    });
});
