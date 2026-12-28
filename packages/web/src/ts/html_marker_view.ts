import { Preconditions } from "@commutelive/common";
import { type LatLng, Point } from "./geometry";
import type HtmlMarker from "./html_marker";
import type { MarkerView } from "./map/map";
import type { MapCanvasProjection } from "./map_canvas_projection";

export interface MarkerViewProjection extends MapCanvasProjection {
    getWorldWidth(): number;
}

/**
 * The view's size as a fraction of the world's width. Browsers can't lay out an element
 * as wide as the whole world when zoomed in: Firefox limits lengths to about 18 million pixels.
 */
const WORLD_FRACTION = 1 / 256;

/**
 * Scales with the world, and positions markers as percentages of its size, so that zooming
 * moves the markers without interrupting their transitions.
 */
export default class HtmlMarkerView implements MarkerView {
    private readonly root = document.createElement("div");

    // tracked by object, as routes can each show a marker for the same vehicle
    private readonly markers = new Set<HtmlMarker>();

    private proj: MarkerViewProjection | null = null;

    private attached = false;

    public constructor(private readonly referencePoint: LatLng) {
        this.root.classList.add("html-marker-view");
        this.root.style.position = "absolute";
        // the view covers part of the map, which still needs to receive events
        this.root.style.pointerEvents = "none";
    }

    public attach(parent: Element): void {
        this.attached = true;
        parent.appendChild(this.root);
        this.markers.forEach(m => m.onAdd());
    }

    public detach(): void {
        this.attached = false;
        this.root.remove();
    }

    public draw(proj: MarkerViewProjection): void {
        const isFirstDraw = this.proj == null;
        this.proj = proj;

        const pos = proj.fromLatLngToDivPixel(this.referencePoint);
        const size = proj.getWorldWidth() * WORLD_FRACTION;
        this.root.style.top = `${pos.y}px`;
        this.root.style.left = `${pos.x}px`;
        this.root.style.width = `${size}px`;
        this.root.style.height = `${size}px`;

        if (isFirstDraw) {
            this.markers.forEach(m => m.draw(false));
        }
    }

    public addMarker(m: HtmlMarker): void {
        Preconditions.assert(!this.markers.has(m), `Marker with id '${m.getId()}' was already added.`);
        this.markers.add(m);

        this.root.appendChild(m.getRootElement());
        m.setFromLatLngToPercentProvider(this.fromLatLngToPercentProvider);

        if (this.attached) {
            m.onAdd();
        }
        if (this.proj != null) {
            m.draw(false);
        }
    }

    public removeMarker(m: HtmlMarker): void {
        if (this.markers.delete(m)) {
            this.root.removeChild(m.getRootElement());
        }
    }

    private readonly fromLatLngToPercentProvider = () => {
        const { proj } = this;
        return proj && ((latLng: LatLng) => this.fromLatLngToPercent(proj, latLng));
    };

    private fromLatLngToPercent(proj: MarkerViewProjection, latLng: LatLng): Point {
        const size = proj.getWorldWidth() * WORLD_FRACTION;
        const reference = proj.fromLatLngToDivPixel(this.referencePoint);
        const pixel = proj.fromLatLngToDivPixel(latLng);
        return new Point({
            x: (pixel.x - reference.x) / size * 100,
            y: (pixel.y - reference.y) / size * 100,
        });
    }
}
