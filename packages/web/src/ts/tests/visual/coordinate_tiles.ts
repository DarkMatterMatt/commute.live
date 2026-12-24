import type { Page, Route } from "@playwright/test";
import sharp from "sharp";

const TILE_SIZE = 256;
const GRID_DIVISIONS = 4;

// Raster tile requests carry the tile as !1i<zoom>!2i<x>!3i<y> in their pb parameter
const TILE_PATTERN = /!1m4!1i(\d+)!2i(\d+)!3i(\d+)!/;
// The base map layer is !2m3!1e0; other layers draw on top of it
const BASE_LAYER_PATTERN = /!2m3!1e0!/;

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
        + `<rect width="${TILE_SIZE}" height="${TILE_SIZE}" fill="#8a9199"/>`
        + `<g stroke="#a3aab2" stroke-width="1">${gridLines}</g>`
        + `<path d="M0.5 0.5H${TILE_SIZE}M0.5 0.5V${TILE_SIZE}" stroke="#3d4248" stroke-width="1"/>`
        + "<g font-family=\"monospace\" font-size=\"12\" fill=\"#22262a\">"
        + `<text x="6" y="16">${zoom}/${x}/${y}</text>`
        + `<text x="6" y="32">${lat.toFixed(5)}, ${lng.toFixed(5)}</text>`
        + "</g></svg>";
}

// Maps draws tiles onto a canvas, so they need to be a bitmap format and allowed across origins
async function fulfillTile(route: Route, svg: string) {
    const body = await sharp(Buffer.from(svg)).png().toBuffer();
    return route.fulfill({ body, contentType: "image/png", headers: { "Access-Control-Allow-Origin": "*" } });
}

/**
 * Replaces Google's map tiles with plain tiles labelled with their coordinates, so screenshots
 * don't change when Google updates its map, and a route or marker that moves shows against the
 * labels. Returns the coordinate tiles served, as zoom/x/y.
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
            return fulfillTile(route, TRANSPARENT_TILE);
        }

        const [, zoom, x, y] = tile.map(Number);
        servedTiles.push(`${zoom}/${x}/${y}`);
        return fulfillTile(route, coordinateTileSvg(zoom, x, y));
    });

    return servedTiles;
}
