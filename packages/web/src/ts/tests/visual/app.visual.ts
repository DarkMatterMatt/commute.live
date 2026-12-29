import { expect, type Page, test } from "@playwright/test";
import LZString from "lz-string";
import { useCoordinateTiles } from "./coordinate_tiles";
import { APP_URL, serveApp, useFakeApi } from "./fake_backend";

// The time every recorded vehicle was last updated
const VEHICLES_UPDATED_AT = 1798084800000;

const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 375, height: 667 };

const TEST_STYLES = `
    /* Google's logo, attribution and controls change with the Maps API version */
    .gm-style-cc, .gm-style .gmnoprint, .gm-style .gm-control-active, .gm-style .gm-bundled-control,
    .gm-style a[href^="https://maps.google.com/maps"] { visibility: hidden !important; }

    /* The notice Maps shows when it loads without an API key, as the tests do */
    #map > div:has(.dismissButton) { display: none !important; }

    /* Show vehicles as just updated, as they would otherwise fade out over time */
    .html-marker > div { opacity: 1 !important; transition: none !important; }
`;

type MapProvider = "google" | "maplibre";

interface StateOptions {
    darkMode: boolean;
    hideAbout: boolean;
    mapProvider: MapProvider;
}

function stateHash({ darkMode, hideAbout, mapProvider }: StateOptions): string {
    const state = {
        version: 4,
        // routes that don't overlap, as overlapping routes stack in the order their requests finish
        routes: [
            ["FAKE_NZL_AKL|OUT", true, "#E67C13"],
            ["FAKE_NZL_AKL|138", true, "#E94537"],
        ],
        settings: {
            currentRegion: "FAKE_NZL_AKL",
            darkMode,
            showZoom: false,
            hideAbout,
            mapProvider,
            simpleMapFeatures: true,
        },
        map: [-36.864373, 174.766635, 13],
    };
    return LZString.compressToEncodedURIComponent(JSON.stringify(state));
}

async function openApp(
    page: Page,
    { darkMode = true, hideAbout = true, mapProvider = "google" }: Partial<StateOptions> = {},
) {
    await serveApp(page);
    const unknownRequests = await useFakeApi(page);
    const servedTiles = await useCoordinateTiles(page);
    await page.clock.setFixedTime(VEHICLES_UPDATED_AT);

    await page.goto(`${APP_URL}#${stateHash({ darkMode, hideAbout, mapProvider })}`);
    await page.addStyleTag({ content: TEST_STYLES });
    await expect(page.locator(".html-marker")).toHaveCount(13);
    await page.waitForLoadState("networkidle");
    expect(unknownRequests).toEqual([]);
    expect(servedTiles).not.toEqual([]);
}

async function openOfflinePage(page: Page, { darkMode }: { darkMode: boolean }) {
    await serveApp(page);
    // stops the page probing for a connection and reloading
    await page.clock.install();
    await page.goto(`${APP_URL}offline.html#${stateHash({ darkMode, hideAbout: true, mapProvider: "google" })}`);
    await page.waitForLoadState("networkidle");
}

async function expectScreenshot(page: Page, name: string[]) {
    await expect(page).toHaveScreenshot(name);
}

test.describe("desktop", () => {
    test.use({ viewport: DESKTOP });

    test("map", async ({ page }) => {
        await openApp(page);
        await expectScreenshot(page, ["desktop", "map.png"]);
    });

    test("map with MapLibre", async ({ page }) => {
        await openApp(page, { mapProvider: "maplibre" });
        await expect(page.locator("#map .maplibregl-canvas")).toBeVisible();
        await expectScreenshot(page, ["desktop", "maplibre", "map.png"]);
    });

    test("routes panel", async ({ page }) => {
        await openApp(page);
        await page.locator("#nav-show").click();
        await expectScreenshot(page, ["desktop", "routes.png"]);
    });

    test("routes panel in light mode", async ({ page }) => {
        await openApp(page, { darkMode: false });
        await page.locator("#nav-show").click();
        await expectScreenshot(page, ["desktop", "light", "routes.png"]);
    });

    test("settings panel", async ({ page }) => {
        await openApp(page);
        await page.locator("#nav-show").click();
        await page.locator("#nav-settings").click();
        await expectScreenshot(page, ["desktop", "settings.png"]);
    });

    test("about panel", async ({ page }) => {
        await openApp(page, { hideAbout: false });
        await page.locator("#nav-show").click();
        await page.locator("#nav-about").click();
        // The footer shows the year the app was built
        await page.locator("#about .footer span").evaluate(el => {
            el.textContent = el.textContent.replace(/\d{4}/, "2026");
        });
        await expectScreenshot(page, ["desktop", "about.png"]);
    });
});

test.describe("mobile", () => {
    test.use({ viewport: MOBILE });

    test("map", async ({ page }) => {
        await openApp(page);
        await expectScreenshot(page, ["mobile", "map.png"]);
    });

    test("map with MapLibre", async ({ page }) => {
        await openApp(page, { mapProvider: "maplibre" });
        await expect(page.locator("#map .maplibregl-canvas")).toBeVisible();
        await expectScreenshot(page, ["mobile", "maplibre", "map.png"]);
    });

    test("routes tab", async ({ page }) => {
        await openApp(page);
        await page.locator("#nav-routes").click();
        await expectScreenshot(page, ["mobile", "routes.png"]);
    });

    test("offline page", async ({ page }) => {
        await openOfflinePage(page, { darkMode: true });
        await expectScreenshot(page, ["mobile", "offline.png"]);
    });

    test("offline page in light mode", async ({ page }) => {
        await openOfflinePage(page, { darkMode: false });
        await expectScreenshot(page, ["mobile", "light", "offline.png"]);
    });
});
