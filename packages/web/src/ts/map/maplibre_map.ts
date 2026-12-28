import "maplibre-gl/dist/maplibre-gl.css";
import type { LatLng } from "@commutelive/common";
import { Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { LatLng as GeometryLatLng, Point } from "../geometry";
import { normalizeLng } from "../helpers";
import HtmlMarkerView, { type MarkerViewProjection } from "../html_marker_view";
import type { MapOptions, MapPolyline, MapTheme, MapView, PolylineOptions } from "./map";
import { MapLibreLocation } from "./maplibre_location";
import { addParkLayers, getStyle, setSimpleFeatures } from "./maplibre_map_themes";
import { MapLibreOverlays } from "./maplibre_overlays";
import { MapLibrePolyline } from "./maplibre_polyline";

const TILE_SIZE = 512;

/** MapLibre's world is 512 × 2^zoom pixels wide, so the same view is one zoom level lower. */
const GOOGLE_ZOOM_OFFSET = 1;

export class MapLibreMapAdapter implements MapView {
    public readonly markerView: HtmlMarkerView;

    private readonly map: MapLibreMap;

    private readonly zoomControl = new NavigationControl({ showCompass: false });

    private hasZoomControl = false;

    private readonly overlays: MapLibreOverlays;

    private theme: MapTheme;

    private location: MapLibreLocation | undefined;

    public constructor({ container, center, zoom, theme }: MapOptions) {
        this.theme = theme;
        // MapLibre looks for its worker beside its own file, which isn't where Vite puts it
        setWorkerUrl(workerUrl);
        this.map = new MapLibreMap({
            container,
            style: getStyle(theme.darkMode).url,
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
            const style = getStyle(this.theme.darkMode);
            addParkLayers(this.map, style);
            setSimpleFeatures(this.map, style, this.theme.simpleFeatures);
        });
        this.overlays = new MapLibreOverlays(this.map);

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
            // a full reload, rather than a diff, so the style.load listeners run again
            this.overlays.styleChanging();
            this.map.setStyle(getStyle(theme.darkMode).url, { diff: false });
        }
        else {
            setSimpleFeatures(this.map, getStyle(theme.darkMode), theme.simpleFeatures);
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

    public addPolyline(options: PolylineOptions): MapPolyline {
        return new MapLibrePolyline(this.overlays, options);
    }

    public showLocation(coords: GeolocationCoordinates | null): void {
        if (coords == null) {
            this.location?.remove();
            this.location = undefined;
        }
        else if (this.location == null) {
            this.location = new MapLibreLocation(this.overlays, coords);
        }
        else {
            this.location.setPosition(coords);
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
