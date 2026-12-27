import type { LatLng } from "@commutelive/common";
import type HtmlMarker from "../html_marker";

export const MAP_PROVIDERS = ["google", "maplibre"] as const;

export type MapProvider = typeof MAP_PROVIDERS[number];

export function isMapProvider(value: unknown): value is MapProvider {
    return MAP_PROVIDERS.some(p => p === value);
}

export interface MapTheme {
    darkMode: boolean;
    /** Hides points of interest and other clutter. */
    simpleFeatures: boolean;
}

export interface MapOptions {
    container: HTMLElement;
    center: LatLng;
    /** On Google's scale, which the saved state uses. */
    zoom: number;
    theme: MapTheme;
}

export interface PolylineOptions {
    path: LatLng[];
    color: string;
    /** Between 0 and 1. */
    opacity: number | undefined;
    /** Lines with a higher zIndex are drawn above lines with a lower one. */
    zIndex: number | undefined;
}

export interface MapPolyline {
    setColor(color: string): void;
    remove(): void;
}

/** Positions HTML markers, such as vehicles, over the map. */
export interface MarkerView {
    addMarker(marker: HtmlMarker): void;
    removeMarker(marker: HtmlMarker): void;
}

export interface MapView {
    readonly markerView: MarkerView;

    getCenter(): LatLng;
    panTo(position: LatLng): void;

    /**
     * Calls the listener after the map stops moving, with the zoom on Google's scale, which the
     * saved state uses.
     */
    onIdle(listener: (center: LatLng, zoom: number) => void): void;

    setTheme(theme: MapTheme): void;
    setZoomControl(visible: boolean): void;

    addPolyline(options: PolylineOptions): MapPolyline;

    /** Shows the user's location and its accuracy, or hides it when null. */
    showLocation(coords: GeolocationCoordinates | null): void;
}
