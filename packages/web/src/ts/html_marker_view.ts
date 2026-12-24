import { Preconditions } from "@commutelive/common";
import { LatLng } from "./geometry";
import type HtmlMarker from "./html_marker";
import type { MarkerView } from "./map/map_adapter";
import { CheckedMapCanvasProjection, type MapCanvasProjection, ShiftedMapCanvasProjection  } from "./shifted_map_canvas_projection";

class HtmlMarkerView extends google.maps.OverlayView implements MarkerView {
    private root = document.createElement("div");

    private referencePoint: LatLng;

    // tracked by object, as routes can each show a marker for the same vehicle
    private markers = new Set<HtmlMarker>();

    private worldWidth: number | null = null;

    private shiftedProj: MapCanvasProjection | null = null;

    private hasDrawn = false;

    private hasAdded = false;

    constructor(map: google.maps.Map) {
        super();
        this.referencePoint = new LatLng(Preconditions.checkExists(map.getCenter()).toJSON());
        this.setMap(map);
    }

    public onAdd(): void {
        this.hasAdded = true;
        this.root.classList.add("html-marker-view");
        this.root.style.position = "absolute";
        this.root.style.height = "0";
        this.root.style.width = "0";
        Preconditions.checkExists(this.getPanes()).markerLayer.appendChild(this.root);
        this.markers.forEach(m => m.onAdd());
    }

    public onRemove(): void {
        this.root.parentNode?.removeChild(this.root);
    }

    public draw(): void {
        this.hasDrawn = true;

        const proj = new CheckedMapCanvasProjection(this.getProjection());
        const pos = proj.fromLatLngToDivPixel(this.referencePoint);
        this.shiftedProj = new ShiftedMapCanvasProjection(proj, pos.y, pos.x);

        this.root.style.top = `${pos.y}px`;
        this.root.style.left = `${pos.x}px`;

        // only redraw markers when zoom/width changes (don't redraw when panning)
        if (proj.getWorldWidth() !== this.worldWidth) {
            this.worldWidth = proj.getWorldWidth();
            this.markers.forEach(m => m.draw(false));
        }
    }

    public getRootElement(): HTMLDivElement {
        return this.root;
    }

    public addMarker(m: HtmlMarker): void {
        Preconditions.assert(!this.markers.has(m), `Marker with id '${m.getId()}' was already added.`);
        this.markers.add(m);

        this.root.appendChild(m.getRootElement());
        m.setFromLatLngToDivPixelProvider(this.fromLatLngToDivPixelProvider);

        if (this.hasAdded) {
            m.onAdd();
        }
        if (this.hasDrawn) {
            m.draw(false);
        }
    }

    public removeMarker(m: HtmlMarker): void {
        if (this.markers.delete(m)) {
            this.root.removeChild(m.getRootElement());
        }
    }

    private readonly fromLatLngToDivPixelProvider = () => this.shiftedProj && this.shiftedProj.fromLatLngToDivPixel;
}

export default HtmlMarkerView;
