import type { MapPolyline, PolylineOptions } from "./map";
import type { MapLibreOverlays, Overlay } from "./maplibre_overlays";

const LINE_WIDTH = 3;

export class MapLibrePolyline implements MapPolyline {
    private readonly overlay: Overlay;

    private color: string;

    public constructor(
        private readonly overlays: MapLibreOverlays,
        { path, color, opacity = 1, zIndex = 0 }: PolylineOptions,
    ) {
        this.color = color;
        this.overlay = overlays.add({
            zIndex,
            data: {
                type: "LineString",
                coordinates: path.map(p => [p.lng, p.lat]),
            },
            createLayer: id => ({
                id,
                source: id,
                type: "line",
                layout: { "line-cap": "round", "line-join": "round" },
                paint: { "line-color": this.color, "line-opacity": opacity, "line-width": LINE_WIDTH },
            }),
        });
    }

    public setColor(color: string): void {
        this.color = color;
        this.overlays.setLineColor(this.overlay, color);
    }

    public remove(): void {
        this.overlays.remove(this.overlay);
    }
}
