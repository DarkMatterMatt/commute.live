import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import type { Page, Route } from "@playwright/test";

// Maps API keys for tests are usually restricted to localhost
export const APP_URL = "http://localhost:8080/";

const DIST_DIR = join(__dirname, "../../../../dist");
const FONTS_DIR = join(require.resolve("@fontsource/roboto/package.json"), "../files");
// Recorded from api.commute.live's FAKE_NZL_AKL region on 2026-12-24, keyed by the last part of
// the path and the query string, with every vehicle's lastUpdated set to the same time
const API_FIXTURES = join(__dirname, "fixtures/api_responses.json");

const CONTENT_TYPES: Record<string, string> = {
    ".css": "text/css",
    ".html": "text/html",
    ".ico": "image/x-icon",
    ".js": "text/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".txt": "text/plain",
    ".woff2": "font/woff2",
    ".xml": "application/xml",
};

// The Roboto weights index.html asks Google Fonts for, served from @fontsource/roboto
const ROBOTO_CSS = [400, 700].map(weight => `@font-face {
    font-family: "Roboto";
    font-weight: ${weight};
    src: url("${APP_URL}fonts/roboto-latin-${weight}-normal.woff2") format("woff2");
}`).join("\n");

async function fulfillFile(route: Route, file: string) {
    try {
        const body = await readFile(file);
        await route.fulfill({ body, contentType: CONTENT_TYPES[extname(file)] ?? "application/octet-stream" });
    }
    catch {
        await route.fulfill({ status: 404 });
    }
}

/** Serves the built app from dist at APP_URL, with fonts that don't change upstream. */
export async function serveApp(page: Page): Promise<void> {
    await page.route(`${APP_URL}**`, route => {
        const path = new URL(route.request().url()).pathname;
        if (path.startsWith("/fonts/")) {
            return fulfillFile(route, join(FONTS_DIR, normalize(path.slice("/fonts/".length))));
        }
        return fulfillFile(route, join(DIST_DIR, normalize(path === "/" ? "/index.html" : path)));
    });
    await page.route("https://fonts.googleapis.com/css2?**", route => (
        route.fulfill({ contentType: "text/css", body: ROBOTO_CSS })
    ));
}

/**
 * Answers every request to the app's API with a recorded response or a 404, and returns the
 * requests that had no recorded response.
 */
export async function useFakeApi(page: Page): Promise<string[]> {
    // index.html preconnects to the API_URL the app was built with
    const html = await readFile(join(DIST_DIR, "index.html"), "utf8");
    const apiOrigin = /<link rel="preconnect" href="([^"]+)"/.exec(html)?.[1];
    if (apiOrigin == null) {
        throw new Error("dist/index.html has no preconnect link to the API");
    }

    const responses: Record<string, unknown> = JSON.parse(await readFile(API_FIXTURES, "utf8"));
    const unknownRequests: string[] = [];

    await page.route(`${apiOrigin}/**`, route => {
        const url = new URL(route.request().url());
        const endpoint = url.pathname.split("/").pop();
        if (endpoint === "generate204") {
            return route.fulfill({ status: 204 });
        }

        const key = `${endpoint}${url.search}`;
        if (!(key in responses)) {
            unknownRequests.push(key);
            return route.fulfill({ status: 404 });
        }
        return route.fulfill({ json: responses[key] });
    });

    // Accept the live vehicle WebSocket and send nothing, so vehicles stay where the API put them
    await page.routeWebSocket(() => true, () => undefined);

    return unknownRequests;
}
