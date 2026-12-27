const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const HIDDEN_LIMIT = 3 * DAY;
const VISIBLE_LIMIT = 7 * DAY;

const FIRST_FETCH_DELAY = 10 * 1000;
const CHECK_INTERVAL = HOUR;

interface LatestVersion {
    sha: string;
    publishedAt: number;
}

interface VersionCheckerOpts {
    commitSha: string;
    window: Pick<Window, "addEventListener" | "fetch"> & {
        document: Pick<Document, "addEventListener" | "visibilityState">;
        location: Pick<Location, "reload">;
        navigator: Pick<Navigator, "onLine">;
    };
    getTime: () => number;
}

/**
 * Reloads the page once it falls far enough behind the deployed version.json, and early when a
 * lazy chunk fails to load because a deploy removed it.
 */
export class VersionChecker {
    /**
     * The last answer from version.json, so we don't need a network fetch to decide whether to
     * reload when the tab is hidden. Mobile browsers can freeze a hidden tab before a fetch
     * returns.
     */
    private latestVersion: LatestVersion | undefined;

    public constructor(
        private readonly opts: VersionCheckerOpts,
    ) { }

    public start(): void {
        const { window } = this.opts;

        // store the latest version soon after load, but never reload on load
        setTimeout(() => void this.fetchLatestVersion(), FIRST_FETCH_DELAY);
        setInterval(() => void this.checkVersion(), CHECK_INTERVAL);

        window.document.addEventListener("visibilitychange", () => this.onVisibilityChange());
        // preventDefault() would make the failed import resolve to undefined instead of rejecting
        window.addEventListener("vite:preloadError", () => void this.onPreloadError());
    }

    private onVisibilityChange(): void {
        const { document, navigator } = this.opts.window;

        // reloading while offline would replace the app with the offline page
        if (!navigator.onLine) {
            return;
        }

        if (document.visibilityState === "hidden") {
            this.reloadIfBehindBy(this.latestVersion, HIDDEN_LIMIT);
        }
        else {
            void this.checkVersion();
        }
    }

    private async onPreloadError(): Promise<void> {
        this.reloadIfBehindBy(await this.fetchLatestVersion(), 0);
    }

    private async checkVersion(): Promise<void> {
        const latest = await this.fetchLatestVersion();
        const isHidden = this.opts.window.document.visibilityState === "hidden";
        this.reloadIfBehindBy(latest, isHidden ? HIDDEN_LIMIT : VISIBLE_LIMIT);
    }

    private reloadIfBehindBy(version: LatestVersion | undefined, limit: number): void {
        const { commitSha, window, getTime } = this.opts;
        if (version != null && version.sha !== commitSha && getTime() - version.publishedAt > limit) {
            window.location.reload();
        }
    }

    private async fetchLatestVersion(): Promise<LatestVersion | undefined> {
        try {
            const res = await this.opts.window.fetch("version.json", { cache: "no-store" });
            const version: LatestVersion = await res.json();
            this.latestVersion = version;
            return version;
        }
        catch {
            // offline, or the response isn't JSON
            return undefined;
        }
    }
}
