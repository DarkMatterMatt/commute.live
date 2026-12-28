import { type LatLng, Preconditions } from "@commutelive/common";
import { LatLng as GeometryLatLng } from "../geometry";
import HtmlMarkerView from "../html_marker_view";
import { getTheme } from "../map_themes";
import { CheckedMapCanvasProjection } from "../shifted_map_canvas_projection";
import type { MapOptions, MapPolyline, MapTheme, MapView, PolylineOptions } from "./map";

const DARK_BACKGROUND = "#17263c";
const LOCATION_COLOR = "#4286f5";

export class GoogleMapAdapter implements MapView {
    public readonly markerView: HtmlMarkerView;

    private readonly map: google.maps.Map;

    private locationCenter: google.maps.Marker | null = null;

    private locationAccuracy: google.maps.Circle | null = null;

    public constructor({ container, center, zoom, theme }: MapOptions) {
        this.map = new google.maps.Map(container, {
            center,
            zoom,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
            backgroundColor: theme.darkMode ? DARK_BACKGROUND : undefined,
            styles: getTheme(theme.darkMode, theme.simpleFeatures),
        });
        this.markerView = new HtmlMarkerView(new GeometryLatLng(this.getCenter()));
        new MarkerOverlay(this.markerView).setMap(this.map);
    }

    public getCenter(): LatLng {
        return Preconditions.checkExists(this.map.getCenter()).toJSON();
    }

    public panTo(position: LatLng): void {
        this.map.panTo(position);
    }

    public onIdle(listener: (center: LatLng, zoom: number) => void): void {
        this.map.addListener("idle", () => {
            const center = this.map.getCenter();
            const zoom = this.map.getZoom();
            if (center != null && zoom != null) {
                listener(center.toJSON(), zoom);
            }
        });
    }

    public setTheme({ darkMode, simpleFeatures }: MapTheme): void {
        this.map.setOptions({ styles: getTheme(darkMode, simpleFeatures) });
    }

    public setZoomControl(visible: boolean): void {
        this.map.setOptions({ zoomControl: visible });
    }

    public addPolyline({ path, color, opacity, zIndex }: PolylineOptions): MapPolyline {
        const polyline = new google.maps.Polyline({
            map: this.map,
            path,
            strokeColor: color,
            strokeOpacity: opacity,
            zIndex,
        });
        return {
            setColor: c => polyline.setOptions({ strokeColor: c }),
            remove: () => polyline.setMap(null),
        };
    }

    public showLocation(coords: GeolocationCoordinates | null): void {
        if (coords == null) {
            this.locationCenter?.setMap(null);
            this.locationAccuracy?.setMap(null);
            return;
        }

        this.locationCenter ??= new google.maps.Marker({
            icon: createLocationIcon(),
            zIndex: 100,
        });
        this.locationAccuracy ??= new google.maps.Circle({
            fillColor: LOCATION_COLOR,
            fillOpacity: 0.2,
            strokeColor: LOCATION_COLOR,
            strokeWeight: 0.5,
        });

        const position = { lat: coords.latitude, lng: coords.longitude };
        this.locationCenter.setPosition(position);
        this.locationCenter.setMap(this.map);
        this.locationAccuracy.setRadius(coords.accuracy);
        this.locationAccuracy.setCenter(position);
        this.locationAccuracy.setMap(this.map);
    }
}

function createLocationIcon(): google.maps.Icon {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="12" style="fill: #fff"/>
            <circle cx="12" cy="12" r="10.5" style="fill: ${LOCATION_COLOR}"/>
        </svg>
    `;

    return {
        url: `data:image/svg+xml;utf8,${svg.replace(/\s+/g, " ").replace(/#/g, "%23")}`,
        scaledSize: new google.maps.Size(12, 12),
        anchor: new google.maps.Point(6, 6),
    };
}

class MarkerOverlay extends google.maps.OverlayView {
    public constructor(private readonly markerView: HtmlMarkerView) {
        super();
    }

    public onAdd(): void {
        this.markerView.attach(Preconditions.checkExists(this.getPanes()).markerLayer);
    }

    public onRemove(): void {
        this.markerView.detach();
    }

    public draw(): void {
        this.markerView.draw(new CheckedMapCanvasProjection(this.getProjection()));
    }
}
