import type { StyleSpecification } from "maplibre-gl";

/** Styles for OpenFreeMap, whose free OpenStreetMap tiles need no key: https://openfreemap.org */
export async function loadStyle(darkMode: boolean): Promise<StyleSpecification> {
    return darkMode
        ? (await import("./styles/dark")).DARK
        : (await import("./styles/light")).LIGHT;
}
