import "../scss/offline.scss";
import { localStorageEnabled } from "./helpers";
import { isDarkMode, readState } from "./state_storage";

const FIRST_PROBE_DELAY = 2000;
const MAX_PROBE_DELAY = 30 * 1000;
const PROBE_TIMEOUT = 10 * 1000;

async function isOnline(): Promise<boolean> {
    try {
        const res = await fetch("version.json", {
            cache: "no-store",
            signal: AbortSignal.timeout(PROBE_TIMEOUT),
        });
        // a captive portal can answer 200 with its own HTML
        return res.ok && (res.headers.get("content-type")?.includes("json") ?? false);
    }
    catch {
        return false;
    }
}

/** Reloads the page once the site answers again. */
function reloadWhenOnline() {
    let delay = FIRST_PROBE_DELAY;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let probing = false;

    async function probe() {
        if (probing) {
            return;
        }
        probing = true;
        clearTimeout(timer);
        const online = await isOnline();
        probing = false;

        if (!online) {
            timer = setTimeout(() => void probe(), delay);
            delay = Math.min(delay * 2, MAX_PROBE_DELAY);
        }
        // opened directly, reloading would only show this page again
        else if (/\/offline(\.html)?$/.test(location.pathname)) {
            location.replace("./");
        }
        else {
            location.reload();
        }
    }

    window.addEventListener("online", () => void probe());
    // mobile browsers freeze timers in hidden tabs
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            void probe();
        }
    });
    document.getElementById("retry")?.addEventListener("click", () => void probe());
    timer = setTimeout(() => void probe(), delay);
}

/** Uses the app's light or dark theme, from the same saved settings or share link the app reads. */
function applyTheme() {
    try {
        const state = readState(location.hash, () => (localStorageEnabled() ? localStorage : undefined));
        document.body.classList.toggle("theme-dark", isDarkMode(state));
    }
    catch {
        // unreadable saved state: keep the light theme
    }
}

applyTheme();
reloadWhenOnline();
