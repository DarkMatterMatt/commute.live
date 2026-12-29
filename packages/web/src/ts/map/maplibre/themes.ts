import type { StyleSpecification } from "maplibre-gl";
import type { MapTheme } from "../map";
import { DARK } from "./styles/dark";
import { LIBERTY } from "./styles/liberty";

/** OpenFreeMap's styles, whose free OpenStreetMap tiles need no key: https://openfreemap.org */
export function getStyle(theme: MapTheme): { style: StyleSpecification; globalState: { simple: boolean } } {
    return {
        style: theme.darkMode ? DARK : LIBERTY,
        globalState: { simple: theme.simpleFeatures },
    };
}
