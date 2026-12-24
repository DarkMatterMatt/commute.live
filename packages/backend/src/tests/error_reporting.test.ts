import { createThrottledReporter } from "../error_reporting";

const HOUR = 60 * 60 * 1000;

describe("createThrottledReporter", () => {
    it("sends the logged Error with its label, message and other objects", () => {
        const exceptions: [Error, Record<string, unknown>][] = [];
        const report = createThrottledReporter({
            captureException: (err, extra) => {
                exceptions.push([err, extra]);
            },
            captureMessage: () => {},
            now: () => 0,
            minIntervalMs: HOUR,
        });
        const url = "https://api.transport.nsw.gov.au/v1/gtfs/vehiclepos/buses";
        const err = new Error("Got status 401");

        report("AUSSYD/realtime/poll", "Error looking for realtime updates", [url, err]);

        const extra = {
            label: "AUSSYD/realtime/poll",
            message: "Error looking for realtime updates",
            moreObjects: [url],
        };
        expect(exceptions).toEqual([[err, extra]]);
    });

    it("sends each repeated error at most once per interval", () => {
        const messages: string[] = [];
        let now = 0;
        const report = createThrottledReporter({
            captureException: () => {},
            captureMessage: message => {
                messages.push(message);
            },
            now: () => now,
            minIntervalMs: HOUR,
        });
        const items = { expected: ["route_id"], received: [] };

        report("SQLBatcher", "Incorrect number of items", [items]);
        now = HOUR - 1;
        report("SQLBatcher", "Incorrect number of items", [items]);
        report("SQLBatcher", "Failed to initialize SqlBatcher", []);
        now = HOUR;
        report("SQLBatcher", "Incorrect number of items", [items]);

        expect(messages).toEqual([
            "SQLBatcher: Incorrect number of items",
            "SQLBatcher: Failed to initialize SqlBatcher",
            "SQLBatcher: Incorrect number of items",
        ]);
    });
});
