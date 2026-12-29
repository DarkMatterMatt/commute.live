import type { StyleSpecification } from "maplibre-gl";

/** OpenFreeMap's styles, whose free OpenStreetMap tiles need no key: https://openfreemap.org */
export async function loadStyle(darkMode: boolean): Promise<StyleSpecification> {
    return darkMode
        ? (await import("./styles/dark")).DARK
        : (await import("./styles/liberty")).LIBERTY;
}
