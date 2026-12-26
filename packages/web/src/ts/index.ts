import "../scss/styles.scss";
import "./error_reporting";

import { createPromise, type LiveVehicle, Preconditions, sleep } from "@commutelive/common";
import type { Analytics } from "./analytics";
import Api, { NetworkError } from "./api";
import { ConsoleAnalytics } from "./console_analytics";
import { largeScreen } from "./helpers";
import { loadMapLibrary } from "./map/load_map";
import { isMapProvider, type MapOptions, type MapTheme, type MapView } from "./map/map";
import { PostHogAnalytics } from "./posthog_analytics";
import Search from "./search";
import { settings } from "./settings";
import State from "./state";
import { VersionChecker } from "./version_checker";

const OPEN_MENU_ON_FIRST_VISIT_TIMEOUT = 5 * 1000;

// before anything loads a lazy chunk, so it sees the chunk fail
new VersionChecker({
    commitSha: process.env.COMMIT_SHA ?? "",
    builtAt: Number(process.env.BUILT_AT),
    window,
    getTime: Date.now,
}).start();

const posthogKey = process.env.POSTHOG_KEY;
const posthogHost = process.env.POSTHOG_HOST;
const analytics: Analytics = posthogKey && posthogHost
    ? new PostHogAnalytics({
        key: posthogKey,
        host: posthogHost,
        // a separate chunk, so PostHog isn't part of the main bundle
        loadPostHog: async () => (await import("posthog-js")).default,
    })
    : new ConsoleAnalytics();

if (!process.env.API_URL || !process.env.WS_URL) {
    throw new Error("API_URL and WS_URL must be set");
}
const api = new Api({
    apiUrl: process.env.API_URL,
    wsUrl: process.env.WS_URL,
    fetch,
    createWebSocket: url => new WebSocket(url),
});

const state = new State({ analytics, api });

/*
 * DOM Element References
 */

function getElementById(elementId: string): HTMLElement {
    return Preconditions.checkExists(document.getElementById(elementId), `Element with id ${elementId} not found`);
}

const $map = getElementById("map");
const $searchInput = getElementById("search") as HTMLInputElement;
const $dropdownFilter = getElementById("results");
const $activeRoutes = getElementById("active");
const $activeRouteAttributions = getElementById("region-attributions");
const $main = getElementById("main");
const $navShow = getElementById("nav-show");
const $navHide = getElementById("nav-hide");
const $navAbout = getElementById("nav-about");
const $error = getElementById("error");
const [$errorMessage] = $error.getElementsByClassName("message");
const [$errorBtn] = $error.getElementsByClassName("btn");

/*
 * Nav Map
 */

const navMap: [HTMLElement, HTMLElement][] = [
    [getElementById("nav-map"), getElementById("map")],
    [getElementById("nav-routes"), getElementById("routes")],
    [getElementById("nav-settings"), getElementById("settings")],
    [getElementById("nav-about"), getElementById("about")],
];
let [navActive] = navMap;

/*
 * Functions
 */

function hideError() {
    $error.classList.remove("show");
    setTimeout(() => $errorBtn.classList.remove("show"), 150);
}

let errorBtnCallback: null | (() => void) = null;
function showError(msg: string, btnText?: string, btnCallback: null | (() => void) = null) {
    $errorMessage.textContent = msg;

    if (btnText != null) {
        $errorBtn.textContent = btnText;
        $errorBtn.classList.add("show");
        errorBtnCallback = btnCallback;
    }

    $error.classList.add("show");
}

function selectNavTab($tab: HTMLElement, $target: HTMLElement) {
    if ($tab.classList.contains("active")) {
        // already active
        return;
    }
    $tab.classList.add("active");
    $target.classList.add("active");

    navActive[0].classList.remove("active");
    navActive[1].classList.remove("active");
    navActive = [$tab, $target];
}

function showNav() {
    $main.classList.add("show");
    $map.classList.add("nav-show");

    // desktop: select the routes tab if the map tab was selected
    if (largeScreen() && navActive[0] === navMap[0][0]) {
        selectNavTab(...navMap[1]);
    }
}

function hideNav() {
    if (!largeScreen()) {
        // never hide the nav on mobile, cause there's no way to bring it back
        return;
    }
    $main.classList.remove("show");
    $map.classList.remove("nav-show");
}

function toggleNav() {
    if ($main.classList.contains("show")) {
        hideNav();
    }
    else {
        showNav();
    }
}

function setClass($elem: HTMLElement, name: string, enabled: boolean) {
    if (enabled) {
        $elem.classList.add(name);
    }
    else {
        $elem.classList.remove(name);
    }
}

function onGeolocationError(err: GeolocationPositionError) {
    if (err.code === err.PERMISSION_DENIED) {
        // disable settings that require the location
        settings.setVal("showLocation", false);
        settings.setVal("centerOnLocation", false);

        showError("You've denied access to your location, so I can't enable this setting.", "Ok");
    }
    console.warn(err);
}

(async (): Promise<void> => {
    // export things to global scope for development
    if (process.env.NODE_ENV === "development") {
        Object.assign(window, {
            api,
            settings,
            state,
        });
    }

    /*
     * Offline
     */

    // browser is offline
    if (window.navigator.onLine === false) {
        const [promise, resolve] = createPromise<void>();
        window.addEventListener("online", () => resolve());
        showError("Waiting for network connection...");
        await promise;
        hideError();
    }

    const savedMapProvider = state.readSavedSetting("mapProvider");
    const mapProvider = isMapProvider(savedMapProvider)
        ? savedMapProvider
        : settings.getSetting("mapProvider").defaultValue;
    let createMap: (options: MapOptions) => MapView;
    try {
        createMap = await loadMapLibrary(mapProvider, process.env.GMAPS_KEY ?? "");
    }
    catch (e) {
        console.error(e);
        showError("The map failed to load, retrying in 5 seconds...");
        await sleep(5000);
        window.location.reload();
        return;
    }

    // server is offline
    while (!await api.isOnline()) {
        showError("Connecting to server failed, retrying automatically...");
        await sleep(2000);
    }
    hideError();

    /*
     * Pre-init
     */

    settings.setRegions(await api.queryRegions());

    const { map: { center, zoom } } = await state.load();

    settings.getSetting("darkMode").addChangeListener(v => setClass(document.body, "theme-dark", v));
    if (!largeScreen()) {
        showNav();
    }

    /*
     * Init
     */

    const getMapTheme = (): MapTheme => ({
        darkMode: settings.getVal("darkMode"),
        simpleFeatures: settings.getVal("simpleMapFeatures"),
    });

    settings.setVal("mapProvider", mapProvider);

    let map: MapView;
    try {
        map = createMap({ container: $map, center, zoom, theme: getMapTheme() });
    }
    catch (e) {
        if (mapProvider === "google") {
            throw e;
        }
        // MapLibre needs WebGL2, which some devices don't have
        console.error(e);
        settings.setVal("mapProvider", "google");
        window.location.reload();
        return;
    }
    state.setMap(map);
    state.setActiveRegionsElem($activeRoutes);
    state.setActiveRegionAttributionsElem($activeRouteAttributions);

    const search = new Search(state, api, $searchInput, $dropdownFilter);

    /*
     * Add settings event listeners
     */

    settings.getSetting("mapProvider").addChangeListener(() => window.location.reload(), false);

    map.onIdle((center, zoom) => {
        state.save("map", [center.lat, center.lng, zoom]);
    });

    settings.getSetting("currentRegion").addChangeListener(s => search.setRegion(s));

    settings.getSetting("currentRegion").addChangeListener(async s => {
        // when the region manually changes, pan to the new region
        if (s !== "SMART") {
            const region = await api.queryRegion(s);
            map.panTo(region.location);
        }
    }, false);

    settings.getSetting("hideAbout").addChangeListener(v => setClass($navAbout, "hide", v));
    settings.getSetting("showMenuToggle").addChangeListener(v => setClass($navShow, "hide-0-899", !v));

    settings.getSetting("darkMode").addChangeListener(() => map.setTheme(getMapTheme()), false);
    settings.getSetting("simpleMapFeatures").addChangeListener(() => map.setTheme(getMapTheme()), false);

    settings.getSetting("showZoom").addChangeListener(b => map.setZoomControl(b));

    settings.getSetting("centerOnLocation").addChangeListener(centerOnLocation => {
        if (centerOnLocation) {
            navigator.geolocation.getCurrentPosition(
                pos => map.panTo({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                onGeolocationError,
                { maximumAge: 60 * 1000 },
            );
        }
    });

    let geoWatch: number | null = null;
    settings.getSetting("showLocation").addChangeListener(showLocation => {
        if (showLocation) {
            geoWatch = navigator.geolocation.watchPosition(
                pos => map.showLocation(pos.coords),
                onGeolocationError,
                { enableHighAccuracy: true },
            );
        }
        else {
            if (geoWatch != null) {
                navigator.geolocation.clearWatch(geoWatch);
            }
            map.showLocation(null);
        }
    });

    settings.getSetting("animateMarkerPosition").addChangeListener(b => {
        state.getRoutesByShortName().forEach(r => r.setAnimatePosition(b));
    });

    settings.getSetting("snapToRoute").addChangeListener(b => {
        state.getRoutesByShortName().forEach(r => r.setSnapToRoute(b));
    });

    settings.getSetting("markerType").addChangeListener(s => {
        state.getRoutesByShortName().forEach(r => r.setMarkerIconType(s));
    });

    settings.getSetting("showTransitRoutes").addChangeListener(b => {
        state.getRoutesByShortName().forEach(r => r.setShowTransitRoutes(b));
    });

    /*
     * Event Listeners
     */

    $errorBtn.addEventListener("click", () => {
        hideError();
        errorBtnCallback?.();
        errorBtnCallback = null;
    });

    $navShow.addEventListener("click", toggleNav);
    $navHide.addEventListener("click", hideNav);
    $map.addEventListener("mousedown", hideNav); // only auto-hide on desktop

    // navigation
    navMap.forEach(([$tab, $target]) => {
        $tab.addEventListener("click", () => selectNavTab($tab, $target));

        $tab.addEventListener("contextmenu", ev => {
            // disable rightclick/longpress on image
            ev.preventDefault();
            ev.stopPropagation();
            return false;
        });
    });

    // window resizing, we might need to show/hide the nav
    let wasLargeScreen = largeScreen();
    window.addEventListener("resize", () => {
        if (wasLargeScreen && !largeScreen()) {
            // we just went to small screen mode
            showNav();
            selectNavTab(...navMap[0]);
        }
        else if (!wasLargeScreen && largeScreen()) {
            // we just went to large screen mode
            hideNav();
        }
        wasLargeScreen = largeScreen();
    });

    /*
     * PWA
     */

    if ("serviceWorker" in navigator) {
        // some browsers refuse registration (Googlebot, embedded browsers); app works without it
        navigator.serviceWorker.register("service-worker.js", { scope: "." })
            .catch(e => console.warn("Service worker registration failed", e));
    }

    // PWA install to home screen, (event is Chrome only)
    window.addEventListener("beforeinstallprompt", ev => {
        // prevent Chrome 67 and earlier from automatically showing the prompt
        ev.preventDefault();
    });

    /**
     * Load routes & handle live data
     */

    await Promise.all([
        api.wsConnect(),
        state.loadRoutes(),
    ]);

    // listen for messages
    api.onMessage((data: Record<string, any>) => {
        if (data.status !== "success") {
            console.error(data.route, data.message, data);
            return;
        }

        if (data.route === "subscribe" || data.route === "unsubscribe") {
            console.log(data.message);
            return;
        }
        if (data.route === "live/vehicle") {
            state.showVehicle(data as LiveVehicle);
            return;
        }
        if (data.route === "ping") {
            return;
        }

        console.log(data.route, data.message, data);
    });

    api.onWebSocketReconnect(() => {
        state.loadActiveRoutesVehicles().catch(err => {
            if (err instanceof NetworkError) {
                console.warn("Failed to reload vehicles after reconnecting", err);
                return;
            }
            throw err;
        });
    });

    // on a user's first visit, show the menu after 5 seconds if they have a large screen
    if (state.isFirstVisit() && largeScreen()) {
        const timeout = setTimeout(() => showNav(), OPEN_MENU_ON_FIRST_VISIT_TIMEOUT);
        $navShow.addEventListener("click", () => clearTimeout(timeout), { once: true });
    }
})();
