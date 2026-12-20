import { readFileSync } from "node:fs";
import Database from "better-sqlite3";
import { Response } from "node-fetch";
import { makeId } from "../id";
import { RealtimeData } from "../realtime";
import { lightrail_cbdandsoutheast } from "../sources/";

// lightrail_cbdandsoutheast.pb is a response from the real feed, captured at this time. It holds
// eight L2 and six L3 vehicle positions
const SNAPSHOT_TIME = Date.UTC(2026, 11, 14, 8, 55, 46);

function aLightRailSnapshot(): Buffer {
    return readFileSync(new URL("./fixtures/lightrail_cbdandsoutheast.pb", import.meta.url));
}

function anL2Database(): Database.Database {
    const db = new Database(":memory:");
    db.exec("CREATE TABLE routes (route_id TEXT, route_short_name TEXT, route_type INTEGER)");
    db.exec("CREATE TABLE trips (route_id TEXT, trip_id TEXT, direction_id INTEGER)");
    db.prepare("INSERT INTO routes VALUES (?, ?, ?)").run("1001_L2", "L2", 900);
    return db;
}

describe("RealtimeData.getVehicleUpdates", () => {
    let realtimeData: RealtimeData | undefined;

    afterEach(() => {
        realtimeData?.close();
    });

    it("returns the vehicles on the requested route", async () => {
        const db = anL2Database();
        const snapshot = aLightRailSnapshot();
        realtimeData = new RealtimeData({
            sources: [lightrail_cbdandsoutheast],
            queryApi: async () => new Response(snapshot),
            getDatabase: () => db,
            now: () => SNAPSHOT_TIME,
        });
        await realtimeData.checkForRealtimeUpdate();

        const updates = await realtimeData.getVehicleUpdates(makeId(900, "L2"));

        const routeIds = [...updates.values()].map(vp => vp.trip?.route_id);
        expect(routeIds).toEqual(new Array(8).fill("1001_L2"));
    });
});
