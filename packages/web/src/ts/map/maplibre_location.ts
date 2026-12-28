import type { LatLng } from "@commutelive/common";
import type { MapLibreOverlays, Overlay } from "./maplibre_overlays";

const COLOR = "#4286f5";

export class MapLibreLocation {
    private readonly accuracy: Overlay;

    private readonly dot: Overlay;

    public constructor(private readonly overlays: MapLibreOverlays, coords: GeolocationCoordinates) {
        this.accuracy = overlays.add({
            zIndex: 99,
            data: accuracyCircle(coords),
            createLayer: id => ({
                id,
                source: id,
                type: "fill",
                paint: {
                    "fill-color": COLOR,
                    "fill-opacity": 0.2,
                    "fill-outline-color": COLOR,
                },
            }),
        });
        this.dot = overlays.add({
            zIndex: 100,
            data: dotPoint(coords),
            createLayer: id => ({
                id,
                source: id,
                type: "circle",
                paint: {
                    "circle-radius": 5.25,
                    "circle-color": COLOR,
                    "circle-stroke-color": "#fff",
                    "circle-stroke-width": 0.75,
                },
            }),
        });
    }

    public setPosition(coords: GeolocationCoordinates): void {
        this.overlays.setData(this.accuracy, accuracyCircle(coords));
        this.overlays.setData(this.dot, dotPoint(coords));
    }

    public remove(): void {
        this.overlays.remove(this.accuracy);
        this.overlays.remove(this.dot);
    }
}

function dotPoint(coords: GeolocationCoordinates): GeoJSON.Point {
    return { type: "Point", coordinates: [coords.longitude, coords.latitude] };
}

function accuracyCircle(coords: GeolocationCoordinates): GeoJSON.Polygon {
    return circlePolygon({ lat: coords.latitude, lng: coords.longitude }, coords.accuracy);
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
