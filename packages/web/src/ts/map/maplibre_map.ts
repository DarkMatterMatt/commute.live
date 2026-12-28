import "maplibre-gl/dist/maplibre-gl.css";
import type { LatLng } from "@commutelive/common";
import { type AddLayerObject, GeoJSONSource, Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { LatLng as GeometryLatLng, Point } from "../geometry";
import { normalizeLng } from "../helpers";
import HtmlMarkerView, { type MarkerViewProjection } from "../html_marker_view";
import type { MapOptions, MapPolyline, MapTheme, MapView, PolylineOptions } from "./map";

export interface MapStyle {
    url: string;
    /** Hidden in the simple map, as Google hides neighbourhood labels and transit lines. */
    simpleHiddenLayers: string[];
    /** Points of interest, which the simple map limits to parks, as Google's simple theme does. */
    poiLayers: string[];
}

export interface MapStyles {
    light: MapStyle;
    dark: MapStyle;
}

/** Free OpenStreetMap vector tiles that need no key: https://openfreemap.org */
const OPENFREEMAP_STYLES: MapStyles = {
    light: {
        url: "https://tiles.openfreemap.org/styles/liberty",
        simpleHiddenLayers: [
            "label_other",
            ...["tunnel", "road", "bridge"].flatMap(prefix => ["major", "transit"].flatMap(kind => [
                `${prefix}_${kind}_rail`,
                `${prefix}_${kind}_rail_hatching`,
            ])),
        ],
        poiLayers: ["poi_r1", "poi_r7", "poi_r20"],
    },
    dark: {
        url: "https://tiles.openfreemap.org/styles/dark",
        simpleHiddenLayers: [
            "place_other",
            "place_suburb",
            "railway",
            "railway_dashline",
            "railway_minor",
            "railway_minor_dashline",
            "railway_transit",
            "railway_transit_dashline",
        ],
        poiLayers: [],
    },
};

const PARKS_ONLY: NonNullable<Parameters<MapLibreMap["setFilter"]>[1]> = ["==", ["get", "class"], "park"];

const TILE_SIZE = 512;

/** MapLibre's world is 512 × 2^zoom pixels wide, so the same view is one zoom level lower. */
const GOOGLE_ZOOM_OFFSET = 1;

const LOCATION_COLOR = "#4286f5";
const LINE_WIDTH = 3;

interface Overlay {
    id: string;
    zIndex: number;
    data: GeoJSON.GeoJSON;
    createLayer: (id: string) => AddLayerObject;
}

export class MapLibreMapAdapter implements MapView {
    public readonly markerView: HtmlMarkerView;

    private readonly map: MapLibreMap;

    private readonly zoomControl = new NavigationControl({ showCompass: false });

    private hasZoomControl = false;

    /** In drawing order, so they can be added again when a style change drops them. */
    private readonly overlays: Overlay[] = [];

    private styleLoaded = false;

    private theme: MapTheme;

    private nextOverlayId = 0;

    private location: [Overlay, Overlay] | null = null;

    public constructor({ container, center, zoom, theme }: MapOptions, private readonly styles = OPENFREEMAP_STYLES) {
        this.theme = theme;
        // MapLibre looks for its worker beside its own file, which isn't where Vite puts it
        setWorkerUrl(workerUrl);
        this.map = new MapLibreMap({
            container,
            style: this.style().url,
            center: [center.lng, center.lat],
            zoom: zoom - GOOGLE_ZOOM_OFFSET,
            // vehicle icons point north-up, so keep the map north-up and flat
            dragRotate: false,
            pitchWithRotate: false,
            touchPitch: false,
            maxPitch: 0,
            attributionControl: { compact: true },
        });
        this.map.touchZoomRotate.disableRotation();
        this.map.keyboard.disableRotation();

        this.map.on("style.load", () => {
            this.styleLoaded = true;
            this.addParkLayers();
            this.applySimpleFeatures();
            this.overlays.forEach(o => this.addToStyle(o));
        });

        this.markerView = new HtmlMarkerView(new GeometryLatLng(center));
        this.markerView.attach(this.map.getCanvasContainer());
        const markerProjection = new MarkerProjection(this.map);
        this.markerView.draw(markerProjection);
        this.map.on("move", () => this.markerView.draw(markerProjection));
    }

    public getCenter(): LatLng {
        const { lat, lng } = this.map.getCenter();
        return { lat, lng };
    }

    public panTo(position: LatLng): void {
        this.map.panTo([position.lng, position.lat]);
    }

    public onIdle(listener: (center: LatLng, zoom: number) => void): void {
        this.map.on("moveend", () => listener(this.getCenter(), this.map.getZoom() + GOOGLE_ZOOM_OFFSET));
    }

    public setTheme(theme: MapTheme): void {
        const darkModeChanged = theme.darkMode !== this.theme.darkMode;
        this.theme = theme;

        if (darkModeChanged) {
            // a full reload, rather than a diff, so the style.load listener adds the overlays again
            this.styleLoaded = false;
            this.map.setStyle(this.style().url, { diff: false });
        }
        else {
            this.applySimpleFeatures();
        }
    }

    public setZoomControl(visible: boolean): void {
        if (visible === this.hasZoomControl) {
            return;
        }
        this.hasZoomControl = visible;

        if (visible) {
            this.map.addControl(this.zoomControl, "bottom-right");
        }
        else {
            this.map.removeControl(this.zoomControl);
        }
    }

    public addPolyline({ path, color, opacity = 1, zIndex = 0 }: PolylineOptions): MapPolyline {
        const lineLayer = (lineColor: string) => (id: string): AddLayerObject => ({
            id,
            source: id,
            type: "line",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": lineColor, "line-opacity": opacity, "line-width": LINE_WIDTH },
        });

        const overlay = this.addOverlay({
            zIndex,
            data: {
                type: "LineString",
                coordinates: path.map(p => [p.lng, p.lat]),
            },
            createLayer: lineLayer(color),
        });

        return {
            setColor: c => {
                overlay.createLayer = lineLayer(c);
                if (this.styleLoaded) {
                    this.map.setPaintProperty(overlay.id, "line-color", c);
                }
            },
            remove: () => this.removeOverlay(overlay),
        };
    }

    public showLocation(coords: GeolocationCoordinates | null): void {
        if (coords == null) {
            this.location?.forEach(o => this.removeOverlay(o));
            this.location = null;
            return;
        }

        const center = { lat: coords.latitude, lng: coords.longitude };
        const accuracy = circlePolygon(center, coords.accuracy);
        const dot: GeoJSON.Point = { type: "Point", coordinates: [center.lng, center.lat] };

        if (this.location == null) {
            this.location = [
                this.addOverlay({
                    zIndex: 99,
                    data: accuracy,
                    createLayer: id => ({
                        id,
                        source: id,
                        type: "fill",
                        paint: {
                            "fill-color": LOCATION_COLOR,
                            "fill-opacity": 0.2,
                            "fill-outline-color": LOCATION_COLOR,
                        },
                    }),
                }),
                this.addOverlay({
                    zIndex: 100,
                    data: dot,
                    createLayer: id => ({
                        id,
                        source: id,
                        type: "circle",
                        paint: {
                            "circle-radius": 5.25,
                            "circle-color": LOCATION_COLOR,
                            "circle-stroke-color": "#fff",
                            "circle-stroke-width": 0.75,
                        },
                    }),
                }),
            ];
        }
        else {
            this.setOverlayData(this.location[0], accuracy);
            this.setOverlayData(this.location[1], dot);
        }
    }

    private style(): MapStyle {
        return this.theme.darkMode ? this.styles.dark : this.styles.light;
    }

    private applySimpleFeatures(): void {
        if (!this.styleLoaded) {
            return;
        }
        const simple = this.theme.simpleFeatures;
        const { simpleHiddenLayers, poiLayers } = this.style();
        for (const id of [...simpleHiddenLayers, ...poiLayers]) {
            this.setLayerVisible(id, !simple);
        }
        for (const id of poiLayers) {
            this.setLayerVisible(parkLayerId(id), simple);
        }
    }

    /** The simple map keeps park labels, as Google's does, by showing these parks-only copies. */
    private addParkLayers(): void {
        for (const id of this.style().poiLayers) {
            const layer = this.map.getStyle().layers.find(l => l.id === id);
            if (layer?.type === "symbol") {
                this.map.addLayer({
                    ...layer,
                    id: parkLayerId(id),
                    filter: PARKS_ONLY,
                    layout: { ...layer.layout, visibility: "none" },
                }, id);
            }
        }
    }

    private setLayerVisible(id: string, visible: boolean): void {
        if (this.map.getLayer(id) != null) {
            this.map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
        }
    }

    private addOverlay(o: Omit<Overlay, "id">): Overlay {
        const overlay = { ...o, id: `overlay-${this.nextOverlayId++}` };

        const index = this.overlays.findIndex(x => x.zIndex > overlay.zIndex);
        this.overlays.splice(index === -1 ? this.overlays.length : index, 0, overlay);

        if (this.styleLoaded) {
            this.addToStyle(overlay);
        }
        return overlay;
    }

    private addToStyle(overlay: Overlay): void {
        if (this.map.getSource(overlay.id) != null) {
            return;
        }
        this.map.addSource(overlay.id, { type: "geojson", data: overlay.data });

        const index = this.overlays.indexOf(overlay);
        const before = this.overlays.slice(index + 1).find(o => this.map.getLayer(o.id) != null);
        this.map.addLayer(overlay.createLayer(overlay.id), before?.id);
    }

    private removeOverlay(overlay: Overlay): void {
        const index = this.overlays.indexOf(overlay);
        if (index === -1) {
            return;
        }
        this.overlays.splice(index, 1);

        if (this.styleLoaded && this.map.getLayer(overlay.id) != null) {
            this.map.removeLayer(overlay.id);
            this.map.removeSource(overlay.id);
        }
    }

    private setOverlayData(overlay: Overlay, data: GeoJSON.GeoJSON): void {
        overlay.data = data;
        const source = this.styleLoaded ? this.map.getSource(overlay.id) : undefined;
        if (source instanceof GeoJSONSource) {
            source.setData(data);
        }
    }
}

class MarkerProjection implements MarkerViewProjection {
    public constructor(private readonly map: MapLibreMap) {}

    public readonly fromLatLngToDivPixel = (latLng: GeometryLatLng): Point => {
        // the copy of the world nearest the center, which is the one in view
        const lng = normalizeLng(latLng.lng, this.map.getCenter().lng);
        const { x, y } = this.map.project([lng, latLng.lat]);
        return new Point({ x, y });
    };

    public getWorldWidth(): number {
        return TILE_SIZE * (2 ** this.map.getZoom());
    }
}

function parkLayerId(poiLayerId: string): string {
    return `${poiLayerId}-parks`;
}

function circlePolygon(center: LatLng, radiusMetres: number, steps = 64): GeoJSON.Polygon {
    const metresPerDegree = 111_320;
    const latRadius = radiusMetres / metresPerDegree;
    const lngRadius = radiusMetres / (metresPerDegree * Math.cos(center.lat * Math.PI / 180));

    const ring = Array.from({ length: steps + 1 }, (_, i) => {
        const angle = 2 * Math.PI * i / steps;
        return [center.lng + (lngRadius * Math.cos(angle)), center.lat + (latRadius * Math.sin(angle))];
    });
    return { type: "Polygon", coordinates: [ring] };
}
