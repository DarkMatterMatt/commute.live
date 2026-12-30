import { type AddLayerObject, GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";

export interface Overlay {
    readonly id: string;
    readonly zIndex: number;
    data: GeoJSON.GeoJSON;
    readonly createLayer: (id: string) => AddLayerObject;
}

/** GeoJSON layers over the map, which wait for the style to load. */
export class MapLibreOverlays {
    /** In drawing order. */
    private readonly overlays: Overlay[] = [];

    private styleLoaded = false;

    private nextId = 0;

    public constructor(private readonly map: MapLibreMap) {
        // MapLibre destroys the style when the WebGL context is lost, then rebuilds it with the overlays it had
        map.on("webglcontextlost", () => {
            this.styleLoaded = false;
        });
        map.on("style.load", () => {
            this.styleLoaded = true;
            this.overlays.forEach(o => this.addToStyle(o));
        });
    }

    public add(o: Omit<Overlay, "id">): Overlay {
        const overlay = { ...o, id: `overlay-${this.nextId++}` };

        const index = this.overlays.findIndex(x => x.zIndex > overlay.zIndex);
        this.overlays.splice(index === -1 ? this.overlays.length : index, 0, overlay);

        if (this.styleLoaded) {
            this.addToStyle(overlay);
        }
        return overlay;
    }

    public remove(overlay: Overlay): void {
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

    public setData(overlay: Overlay, data: GeoJSON.GeoJSON): void {
        overlay.data = data;
        const source = this.styleLoaded ? this.map.getSource(overlay.id) : undefined;
        if (source instanceof GeoJSONSource) {
            source.setData(data);
        }
    }

    /** createLayer must also return the new color, for when the layer is added again. */
    public setLineColor(overlay: Overlay, color: string): void {
        if (this.styleLoaded && this.map.getLayer(overlay.id) != null) {
            this.map.setPaintProperty(overlay.id, "line-color", color);
        }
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
}
