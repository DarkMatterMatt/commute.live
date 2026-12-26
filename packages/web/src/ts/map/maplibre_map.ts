import "maplibre-gl/dist/maplibre-gl.css";
import { type LatLng, Preconditions } from "@commutelive/common";
import { type AddLayerObject, GeoJSONSource, Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { type LatLng as GeometryLatLng, Point } from "../geometry";
import { nearestLng } from "../helpers";
import type HtmlMarker from "../html_marker";
import type { MapOptions, MapPolyline, MapTheme, MapView, MarkerView, PolylineOptions } from "./map";

export interface MapStyles {
    light: string;
    dark: string;
}

/** Free OpenStreetMap vector tiles that need no key: https://openfreemap.org */
const OPENFREEMAP_STYLES: MapStyles = {
    light: "https://tiles.openfreemap.org/styles/liberty",
    dark: "https://tiles.openfreemap.org/styles/dark",
};

/** MapLibre's tiles are 512px and Google's are 256px, so the same view is one zoom level lower. */
const GOOGLE_ZOOM_OFFSET = 1;

const LOCATION_COLOR = "#4286f5";
const LINE_WIDTH = 3;

/** A GeoJSON source and the layer that draws it, which the app adds on top of the base map. */
interface Overlay {
    id: string;
    zIndex: number;
    data: GeoJSON.GeoJSON;
    createLayer: (id: string) => AddLayerObject;
}

export class MapLibreMapAdapter implements MapView {
    public readonly markerView: MapLibreMarkerView;

    private readonly map: MapLibreMap;

    private readonly zoomControl = new NavigationControl({ showCompass: false });

    private hasZoomControl = false;

    /** The app's overlays, in drawing order. They're added again whenever the style changes. */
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
            style: this.styleUrl(),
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
            this.applySimpleFeatures();
            this.overlays.forEach(o => this.addToStyle(o));
        });

        this.markerView = new MapLibreMarkerView(this.map);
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
            this.map.setStyle(this.styleUrl(), { diff: false });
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

    private styleUrl(): string {
        return this.theme.darkMode ? this.styles.dark : this.styles.light;
    }

    /** Hides the style's points of interest, such as shops and attractions, in simple mode. */
    private applySimpleFeatures(): void {
        if (!this.styleLoaded) {
            return;
        }
        const visibility = this.theme.simpleFeatures ? "none" : "visible";
        for (const layer of this.map.getStyle().layers) {
            if ("source-layer" in layer && layer["source-layer"] === "poi") {
                this.map.setLayoutProperty(layer.id, "visibility", visibility);
            }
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

        // below the next overlay that is already on the map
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

/**
 * Positions HTML markers over a MapLibre map. MapLibre has no layer that pans with the map, so
 * every marker is moved, without animation, whenever the map moves.
 */
class MapLibreMarkerView implements MarkerView {
    private readonly root = document.createElement("div");

    // tracked by object, as routes can each show a marker for the same vehicle
    private readonly markers = new Set<HtmlMarker>();

    public constructor(private readonly map: MapLibreMap) {
        this.root.classList.add("html-marker-view");
        this.root.style.position = "absolute";
        this.root.style.top = "0";
        this.root.style.left = "0";
        this.root.style.height = "0";
        this.root.style.width = "0";
        map.getCanvasContainer().appendChild(this.root);

        map.on("move", () => this.markers.forEach(m => m.reposition()));
    }

    public addMarker(m: HtmlMarker): void {
        Preconditions.assert(!this.markers.has(m), `Marker with id '${m.getId()}' was already added.`);
        this.markers.add(m);

        this.root.appendChild(m.getRootElement());
        m.setFromLatLngToDivPixelProvider(() => this.fromLatLngToDivPixel);
        m.onAdd();
        m.draw(false);
    }

    public removeMarker(m: HtmlMarker): void {
        if (this.markers.delete(m)) {
            this.root.removeChild(m.getRootElement());
        }
    }

    private readonly fromLatLngToDivPixel = (latLng: GeometryLatLng): Point => {
        // the copy of the world nearest the center, which is the one in view
        const lng = nearestLng(latLng.lng, this.map.getCenter().lng);
        const { x, y } = this.map.project([lng, latLng.lat]);
        return new Point({ x, y });
    };
}

/** A polygon approximating a circle of the given radius in metres. */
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
