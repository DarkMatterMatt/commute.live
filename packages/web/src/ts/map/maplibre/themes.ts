import type { StyleSpecification } from "maplibre-gl";
import type { MapTheme } from "../map";
import { createStyle, type GlobalState, type Palette } from "./style";

/** Measured from Google Maps' standard map */
const LIGHT: Palette = {
    land: "#f6f4f4",
    park: "#c2f0d4",
    parkOutline: "#ade4c8",
    pitch: "#a8e6c4",
    hospital: "#fce8e6",
    water: "#90d8ee",
    aeroway: "#e8eaed",
    runway: "#ffffff",
    road: "#d9e1e7",
    roadCasing: "#c3ced6",
    highway: "#8aa4bf",
    highwayCasing: "#7a94b0",
    path: "#e3e8ec",
    transit: "#b0bec5",
    building: "#e8e9ed",
    buildingOutline: "#dadce0",
    boundary: "#9aa0a6",
    textHalo: "#ffffff",
    place: "#3c4043",
    locality: "#3c4043",
    poi: "#546e7a",
    parkLabel: "#1e8e3e",
    transitLabel: "#4e6e8e",
    roadLabel: "#455a64",
    waterLabel: "#3f7f97",
    waterHalo: "#ffffff",
};

/** The colours of Google Maps' night theme in google_maps/themes.ts */
const DARK: Palette = {
    land: "#242f3e",
    park: "#263c3f",
    parkOutline: "#263c3f",
    pitch: "#263c3f",
    hospital: "#242f3e",
    water: "#17263c",
    aeroway: "#2f3948",
    runway: "#38414e",
    road: "#38414e",
    roadCasing: "#212a37",
    highway: "#746855",
    highwayCasing: "#1f2835",
    path: "#38414e",
    transit: "#2f3948",
    building: "#242f3e",
    buildingOutline: "#242f3e",
    boundary: "#4b6878",
    textHalo: "#242f3e",
    place: "#746855",
    locality: "#d59563",
    poi: "#d59563",
    parkLabel: "#6b9a76",
    transitLabel: "#d59563",
    roadLabel: "#9ca5b3",
    waterLabel: "#515c6d",
    waterHalo: "#17263c",
};

export function getGlobalState({ darkMode, simpleFeatures }: MapTheme): GlobalState {
    return { ...(darkMode ? DARK : LIGHT), simple: simpleFeatures };
}

/** A style for OpenFreeMap, whose free OpenStreetMap tiles need no key: https://openfreemap.org */
export function getStyle(theme: MapTheme): StyleSpecification {
    return createStyle(getGlobalState(theme));
}
