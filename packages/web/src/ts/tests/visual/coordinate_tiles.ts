import type { Page, Route } from "@playwright/test";
import { fontFace } from "./fonts";

const TILE_SIZE = 256;
const GRID_DIVISIONS = 4;

// Raster tile requests carry the tile as !1i<zoom>!2i<x>!3i<y> in their pb parameter
const TILE_PATTERN = /!1m4!1i(\d+)!2i(\d+)!3i(\d+)!/;
// The base map layer is !2m3!1e0; other layers draw on top of it
const BASE_LAYER_PATTERN = /!2m3!1e0!/;

const OPENFREEMAP_URL = "https://tiles.openfreemap.org";
const EMPTY_TILES_PATH = "/empty/";

// A 1×1 transparent PNG, for OpenFreeMap's sprite sheet
const EMPTY_PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64",
);

const CORS = { "Access-Control-Allow-Origin": "*" };

const TRANSPARENT_TILE = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_SIZE}" height="${TILE_SIZE}"/>`;

export function tileCornerLatLng(zoom: number, x: number, y: number): { lat: number; lng: number } {
    const n = 2 ** zoom;
    const lng = (x / n * 360) - 180;
    const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * y / n)))) * 180 / Math.PI;
    return { lat, lng };
}

export function coordinateTileSvg(zoom: number, x: number, y: number): string {
    const { lat, lng } = tileCornerLatLng(zoom, x, y);
    const step = TILE_SIZE / GRID_DIVISIONS;
    const gridLines = Array.from({ length: GRID_DIVISIONS - 1 }, (_, i) => (i + 1) * step)
        .map(p => `<path d="M${p} 0V${TILE_SIZE}M0 ${p}H${TILE_SIZE}"/>`)
        .join("");

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_SIZE}" height="${TILE_SIZE}">`
        + `<style>${fontFace("Roboto Mono", "400")}</style>`
        + `<rect width="${TILE_SIZE}" height="${TILE_SIZE}" fill="#8a9199"/>`
        + `<g stroke="#a3aab2" stroke-width="1">${gridLines}</g>`
        + `<path d="M0.5 0.5H${TILE_SIZE}M0.5 0.5V${TILE_SIZE}" stroke="#3d4248" stroke-width="1"/>`
        + "<g font-family=\"Roboto Mono\" font-size=\"12\" fill=\"#22262a\">"
        + `<text x="6" y="16">${zoom}/${x}/${y}</text>`
        + `<text x="6" y="32">${lat.toFixed(5)}, ${lng.toFixed(5)}</text>`
        + "</g></svg>";
}

/** Draws the SVG in the page, as sharp only uses the OS's fonts on macOS. */
async function svgToPng(page: Page, svg: string): Promise<Buffer> {
    const dataUrl = await page.evaluate(async source => {
        const image = new Image();
        image.src = `data:image/svg+xml,${encodeURIComponent(source)}`;
        await image.decode();

        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext("2d")?.drawImage(image, 0, 0);
        return canvas.toDataURL("image/png");
    }, svg);
    return Buffer.from(dataUrl.replace("data:image/png;base64,", ""), "base64");
}

// Maps draws tiles onto a canvas, so they need to be a bitmap format and allowed across origins
async function fulfillTile(page: Page, route: Route, svg: string) {
    const body = await svgToPng(page, svg);
    return route.fulfill({ body, contentType: "image/png", headers: CORS });
}

/**
 * Replaces Google's map tiles with plain tiles labelled with their coordinates, and OpenFreeMap's
 * with empty ones, so screenshots don't change when the maps are updated. On Google's tiles, a
 * route or marker that moves shows against the labels. Returns the tiles served, as zoom/x/y.
 */
export async function useCoordinateTiles(page: Page): Promise<string[]> {
    const servedTiles: string[] = [];

    await page.route(/^https:\/\/maps\.googleapis\.com\/maps\/vt\?/, async route => {
        const pb = new URL(route.request().url()).searchParams.get("pb") ?? "";
        const tile = TILE_PATTERN.exec(pb);

        if (route.request().resourceType() !== "image" || tile == null) {
            // tile metadata, such as clickable places
            return route.fulfill({ contentType: "text/javascript", body: "" });
        }
        if (!BASE_LAYER_PATTERN.test(pb)) {
            return fulfillTile(page, route, TRANSPARENT_TILE);
        }

        const [, zoom, x, y] = tile.map(Number);
        servedTiles.push(`${zoom}/${x}/${y}`);
        return fulfillTile(page, route, coordinateTileSvg(zoom, x, y));
    });

    await page.route(`${OPENFREEMAP_URL}/**`, route => {
        const path = new URL(route.request().url()).pathname;
        if (path === "/planet") {
            const tiles = [`${OPENFREEMAP_URL}${EMPTY_TILES_PATH}{z}/{x}/{y}`];
            return route.fulfill({ json: { tilejson: "3.0.0", tiles, maxzoom: 14 }, headers: CORS });
        }
        if (path.startsWith(EMPTY_TILES_PATH)) {
            servedTiles.push(path.slice(EMPTY_TILES_PATH.length));
            return route.fulfill({ body: "", headers: CORS });
        }
        if (path.startsWith("/sprites/")) {
            return path.endsWith(".png")
                ? route.fulfill({ body: EMPTY_PNG, contentType: "image/png", headers: CORS })
                : route.fulfill({ json: {}, headers: CORS });
        }
        return route.fulfill({ status: 404, headers: CORS });
    });

    return servedTiles;
}
