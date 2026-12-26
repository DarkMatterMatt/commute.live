import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startVersionCheck } from "../version_check";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const RUNNING_SHA = "1111111111111111111111111111111111111111";
const LATEST_SHA = "2222222222222222222222222222222222222222";
const PUBLISHED_AT = Date.UTC(2026, 11, 1);

const FIRST_FETCH_DELAY = 10 * 1000;

class FakeDocument extends EventTarget {
    public visibilityState: DocumentVisibilityState = "visible";

    public async setVisibility(state: DocumentVisibilityState): Promise<void> {
        this.visibilityState = state;
        this.dispatchEvent(new Event("visibilitychange"));
        await vi.advanceTimersByTimeAsync(0);
    }
}

function versionResponse(sha: string): Response {
    return Response.json({ sha, publishedAt: PUBLISHED_AT });
}

function startAt(
    sincePublished: number,
    respond: () => Response = () => versionResponse(LATEST_SHA),
    builtAt = PUBLISHED_AT - (30 * DAY),
) {
    let now = PUBLISHED_AT + sincePublished;
    const document = new FakeDocument();
    const window = new EventTarget();
    const fetch = vi.fn<typeof globalThis.fetch>(async () => respond());
    const reload = vi.fn<() => void>();

    startVersionCheck({
        commitSha: RUNNING_SHA,
        builtAt,
        document,
        window,
        fetch,
        getTime: () => now,
        reload,
        updateServiceWorker: async () => undefined,
    });

    async function advance(ms: number) {
        now += ms;
        await vi.advanceTimersByTimeAsync(ms);
    }

    async function failLazyChunk() {
        window.dispatchEvent(new Event("vite:preloadError"));
        await vi.advanceTimersByTimeAsync(0);
    }

    return { document, fetch, reload, advance, failLazyChunk };
}

beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
});

afterEach(() => {
    vi.useRealTimers();
});

describe("startVersionCheck", () => {
    it("never reloads on load, however far behind", async () => {
        const { fetch, reload, advance } = startAt(30 * DAY);
        await advance(FIRST_FETCH_DELAY);
        expect(fetch).toHaveBeenCalledOnce();
        expect(reload).not.toHaveBeenCalled();
    });

    it("reloads on hide when more than 3 days behind, from the stored answer", async () => {
        const { document, fetch, reload, advance } = startAt((3 * DAY) + MINUTE);
        await advance(FIRST_FETCH_DELAY);
        fetch.mockClear();
        await document.setVisibility("hidden");
        expect(fetch).not.toHaveBeenCalled();
        expect(reload).toHaveBeenCalledOnce();
    });

    it("doesn't reload on hide when 3 days or less behind", async () => {
        const { document, reload, advance } = startAt((3 * DAY) - MINUTE);
        await advance(FIRST_FETCH_DELAY);
        await document.setVisibility("hidden");
        expect(reload).not.toHaveBeenCalled();
    });

    it("reloads on becoming visible when more than 7 days behind", async () => {
        const { document, reload } = startAt((7 * DAY) + MINUTE);
        await document.setVisibility("hidden");
        await document.setVisibility("visible");
        expect(reload).toHaveBeenCalledOnce();
    });

    it("doesn't reload while visible when 7 days or less behind", async () => {
        const { reload, advance } = startAt(6 * DAY);
        await advance(HOUR);
        expect(reload).not.toHaveBeenCalled();
    });

    it("reloads hourly while hidden when more than 3 days behind", async () => {
        const { document, reload, advance } = startAt((3 * DAY) - (30 * MINUTE));
        await document.setVisibility("hidden");
        await advance(HOUR);
        expect(reload).toHaveBeenCalledOnce();
    });

    it("doesn't reload from the stored answer when a check fails", async () => {
        let response = versionResponse(LATEST_SHA);
        const { reload, advance } = startAt((7 * DAY) - FIRST_FETCH_DELAY, () => response);
        await advance(FIRST_FETCH_DELAY);
        response = new Response(null, { status: 503 });
        await advance(HOUR);
        expect(reload).not.toHaveBeenCalled();
    });

    it("never reloads when already on the latest version", async () => {
        const { document, reload, advance, failLazyChunk } = startAt(30 * DAY, () => versionResponse(RUNNING_SHA));
        await advance(HOUR);
        await document.setVisibility("hidden");
        await document.setVisibility("visible");
        await failLazyChunk();
        expect(reload).not.toHaveBeenCalled();
    });

    it("never reloads when version.json is older than this build", async () => {
        const builtAt = PUBLISHED_AT + MINUTE;
        const { document, reload, advance, failLazyChunk } = startAt(30 * DAY, undefined, builtAt);
        await advance(HOUR);
        await document.setVisibility("hidden");
        await document.setVisibility("visible");
        await failLazyChunk();
        expect(reload).not.toHaveBeenCalled();
    });

    it("never reloads when version.json isn't JSON", async () => {
        const { document, reload, advance, failLazyChunk } = startAt(30 * DAY, () => new Response("<!doctype html>"));
        await advance(HOUR);
        await document.setVisibility("hidden");
        await document.setVisibility("visible");
        await failLazyChunk();
        expect(reload).not.toHaveBeenCalled();
    });

    it("reloads when a lazy chunk fails once the latest version is more than 15 minutes old", async () => {
        const { reload, failLazyChunk } = startAt((15 * MINUTE) + 1000);
        await failLazyChunk();
        expect(reload).toHaveBeenCalledOnce();
    });

    it("doesn't reload when a lazy chunk fails while the CDN settles", async () => {
        const { reload, failLazyChunk } = startAt((15 * MINUTE) - 1000);
        await failLazyChunk();
        expect(reload).not.toHaveBeenCalled();
    });
});
