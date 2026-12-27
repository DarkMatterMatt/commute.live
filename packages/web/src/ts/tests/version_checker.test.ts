import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VersionChecker } from "../version_checker";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const RUNNING_SHA = "1111111111111111111111111111111111111111";
const LATEST_SHA = "2222222222222222222222222222222222222222";
const BUILT_AT = Date.UTC(2026, 11, 1);

const FIRST_FETCH_DELAY = 10 * 1000;

class FakeDocument extends EventTarget {
    public visibilityState: DocumentVisibilityState = "visible";

    public async setVisibility(state: DocumentVisibilityState): Promise<void> {
        this.visibilityState = state;
        this.dispatchEvent(new Event("visibilitychange"));
        await vi.advanceTimersByTimeAsync(0);
    }
}

class FakeWindow extends EventTarget {
    public readonly document = new FakeDocument();

    public readonly navigator = { onLine: true };

    public readonly location = { reload: vi.fn<() => void>() };

    public constructor(
        public readonly fetch: typeof globalThis.fetch,
    ) {
        super();
    }
}

function versionResponse(sha: string): Response {
    return Response.json({ sha });
}

function startAt(
    buildAge: number,
    respond: () => Response = () => versionResponse(LATEST_SHA),
) {
    let now = BUILT_AT + buildAge;
    const fetch = vi.fn<typeof globalThis.fetch>(async () => respond());
    const window = new FakeWindow(fetch);

    new VersionChecker({
        commitSha: RUNNING_SHA,
        builtAt: BUILT_AT,
        window,
        getTime: () => now,
    }).start();

    async function advance(ms: number) {
        now += ms;
        await vi.advanceTimersByTimeAsync(ms);
    }

    async function failLazyChunk() {
        window.dispatchEvent(new Event("vite:preloadError"));
        await vi.advanceTimersByTimeAsync(0);
    }

    const { document, navigator, location: { reload } } = window;
    return { document, navigator, fetch, reload, advance, failLazyChunk };
}

beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
});

afterEach(() => {
    vi.useRealTimers();
});

describe("VersionChecker", () => {
    it("never reloads on load, however old the build", async () => {
        const { fetch, reload, advance } = startAt(30 * DAY);
        await advance(FIRST_FETCH_DELAY);
        expect(fetch).toHaveBeenCalledOnce();
        expect(reload).not.toHaveBeenCalled();
    });

    it("reloads on hide from the stored answer, without fetching", async () => {
        const { document, fetch, reload, advance } = startAt((3 * DAY) + MINUTE);
        await advance(FIRST_FETCH_DELAY);
        fetch.mockClear();
        await document.setVisibility("hidden");
        expect(fetch).not.toHaveBeenCalled();
        expect(reload).toHaveBeenCalledOnce();
    });

    it("reloads a hidden tab only once its build is more than 3 days old", async () => {
        const { document, reload, advance } = startAt((3 * DAY) - (30 * MINUTE));
        await advance(FIRST_FETCH_DELAY);
        await document.setVisibility("hidden");
        expect(reload).not.toHaveBeenCalled();
        await advance(HOUR);
        expect(reload).toHaveBeenCalledOnce();
    });

    it("reloads a visible tab only once its build is more than 7 days old", async () => {
        const { reload, advance } = startAt((7 * DAY) - (90 * MINUTE));
        await advance(HOUR);
        expect(reload).not.toHaveBeenCalled();
        await advance(HOUR);
        expect(reload).toHaveBeenCalledOnce();
    });

    it("doesn't reload on hide while offline", async () => {
        const { document, navigator, reload, advance } = startAt((3 * DAY) + MINUTE);
        await advance(FIRST_FETCH_DELAY);
        navigator.onLine = false;
        await document.setVisibility("hidden");
        expect(reload).not.toHaveBeenCalled();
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
        await failLazyChunk();
        expect(reload).not.toHaveBeenCalled();
    });

    it("reloads straight away when a lazy chunk fails and a newer version is deployed", async () => {
        const { reload, failLazyChunk } = startAt(MINUTE);
        await failLazyChunk();
        expect(reload).toHaveBeenCalledOnce();
    });
});
