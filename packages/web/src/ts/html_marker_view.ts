import { Preconditions } from "@commutelive/common";
import type { LatLng } from "./geometry";
import type HtmlMarker from "./html_marker";
import type { MarkerView } from "./map/map";
import { type MapCanvasProjection, ShiftedMapCanvasProjection } from "./shifted_map_canvas_projection";

export interface MarkerViewProjection extends MapCanvasProjection {
    getWorldWidth(): number;
}

export default class HtmlMarkerView implements MarkerView {
    private readonly root = document.createElement("div");

    // tracked by object, as routes can each show a marker for the same vehicle
    private readonly markers = new Set<HtmlMarker>();

    private worldWidth: number | null = null;

    private shiftedProj: MapCanvasProjection | null = null;

    private attached = false;

    public constructor(private readonly referencePoint: LatLng) {
        this.root.classList.add("html-marker-view");
        this.root.style.position = "absolute";
        this.root.style.height = "0";
        this.root.style.width = "0";
    }

    public attach(parent: Element): void {
        this.attached = true;
        parent.appendChild(this.root);
        this.markers.forEach(m => m.onAdd());
    }

    public detach(): void {
        this.attached = false;
        this.root.parentNode?.removeChild(this.root);
    }

    public draw(proj: MarkerViewProjection): void {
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

    public addMarker(m: HtmlMarker): void {
        Preconditions.assert(!this.markers.has(m), `Marker with id '${m.getId()}' was already added.`);
        this.markers.add(m);

        this.root.appendChild(m.getRootElement());
        m.setFromLatLngToDivPixelProvider(this.fromLatLngToDivPixelProvider);

        if (this.attached) {
            m.onAdd();
        }
        if (this.shiftedProj != null) {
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
