const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const HIDDEN_LIMIT = 3 * DAY;
const VISIBLE_LIMIT = 7 * DAY;

// publishedAt is build time, minutes before the deploy goes live: allow a margin over max-age=600
const CDN_SETTLE_TIME = 15 * MINUTE;

const FIRST_FETCH_DELAY = 10 * 1000;
const CHECK_INTERVAL = HOUR;

interface LatestVersion {
    sha: string;
    publishedAt: number;
}

function isLatestVersion(value: unknown): value is LatestVersion {
    return typeof value === "object" && value != null
        && "sha" in value && typeof value.sha === "string"
        && "publishedAt" in value && typeof value.publishedAt === "number";
}

interface VersionCheckOptions {
    /** The commit this page was built from, matching the sha in version.json. */
    commitSha: string;
    document: Pick<Document, "addEventListener" | "visibilityState">;
    window: Pick<Window, "addEventListener">;
    fetch: typeof globalThis.fetch;
    getTime: () => number;
    reload: () => void;
    registration: Pick<ServiceWorkerRegistration, "update"> | undefined;
}

/**
 * Reloads the page once it falls far enough behind the deployed version.json, and early when a
 * lazy chunk fails to load because a deploy removed it.
 */
export function startVersionCheck(
    { commitSha, document, window, fetch, getTime, reload, registration }: VersionCheckOptions,
): void {
    // the last answer from version.json, so deciding on hide needs no network
    let latestVersion: LatestVersion | undefined;

    async function fetchLatestVersion(): Promise<LatestVersion | undefined> {
        try {
            const res = await fetch(`version.json?t=${getTime()}`, { cache: "no-store" });
            const body: unknown = res.ok ? await res.json() : undefined;
            if (isLatestVersion(body)) {
                latestVersion = body;
                return body;
            }
        }
        catch {
            // offline, or the response isn't JSON
        }
        return undefined;
    }

    function isBehindBy(version: LatestVersion | undefined, limit: number): boolean {
        return version != null && version.sha !== commitSha && getTime() - version.publishedAt > limit;
    }

    function reloadIfBehindBy(limit: number) {
        if (isBehindBy(latestVersion, limit)) {
            reload();
        }
    }

    async function checkVersion() {
        registration?.update().catch(() => undefined);
        await fetchLatestVersion();
        reloadIfBehindBy(document.visibilityState === "hidden" ? HIDDEN_LIMIT : VISIBLE_LIMIT);
    }

    // store the latest version soon after load, but never reload on load
    setTimeout(() => void fetchLatestVersion(), FIRST_FETCH_DELAY);
    setInterval(() => void checkVersion(), CHECK_INTERVAL);

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
            // decide now: mobile browsers can freeze the tab before a fetch returns
            reloadIfBehindBy(HIDDEN_LIMIT);
        }
        else {
            void checkVersion();
        }
    });

    // preventDefault() would make the failed import resolve to undefined instead of rejecting
    window.addEventListener("vite:preloadError", () => {
        void fetchLatestVersion().then(latest => {
            // until the CDN settles, a reload could get the old HTML and fail the same way
            if (isBehindBy(latest, CDN_SETTLE_TIME)) {
                reload();
            }
        });
    });
}
