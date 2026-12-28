import { Preconditions } from "@commutelive/common";
import { describe, expect, it } from "vitest";
import { LatLng, Point } from "../geometry";
import HtmlMarker from "../html_marker";
import HtmlMarkerView, { type MarkerViewProjection } from "../html_marker_view";

class FakeProjection implements MarkerViewProjection {
    public constructor(
        private readonly pixelsPerDegree: number,
        private readonly offsetX: number,
    ) {}

    public fromLatLngToDivPixel(latLng: LatLng): Point {
        return new Point({
            x: (latLng.lng * this.pixelsPerDegree) + this.offsetX,
            y: latLng.lat * this.pixelsPerDegree,
        });
    }

    public getWorldWidth(): number {
        return 360 * this.pixelsPerDegree;
    }
}

function createMarker(): HtmlMarker {
    const elem = document.createElement("div");
    const position = new LatLng({ lat: 3, lng: 4 });
    return new HtmlMarker({
        id: "marker",
        elem,
        position,
        smoothMovementDuration: 500,
        smoothMovementEasing: "linear",
    });
}

function getViewRoot(parent: Element): HTMLElement {
    const viewRoot = parent.firstElementChild;
    Preconditions.assert(viewRoot instanceof HTMLElement);
    return viewRoot;
}

/** Resolves the marker's percentages to pixels, as happy-dom has no layout. */
function getPixelOffset(marker: HtmlMarker, viewRoot: HTMLElement): Point {
    const { left, top } = marker.getRootElement().style;
    const { width, height } = viewRoot.style;
    return new Point({
        x: parseFloat(left) / 100 * parseFloat(width),
        y: parseFloat(top) / 100 * parseFloat(height),
    });
}

describe("HtmlMarkerView", () => {
    it("positions markers relative to the reference point", () => {
        const referencePoint = new LatLng({ lat: 1, lng: 2 });
        const view = new HtmlMarkerView(referencePoint);
        const marker = createMarker();
        const parent = document.createElement("div");
        view.attach(parent);
        view.addMarker(marker);

        view.draw(new FakeProjection(10, 0));

        const viewRoot = getViewRoot(parent);
        expect(viewRoot.contains(marker.getRootElement())).toBe(true);
        expect(viewRoot.style.left).toBe("20px");
        expect(viewRoot.style.top).toBe("10px");
        const offset = getPixelOffset(marker, viewRoot);
        expect(offset.x).toBeCloseTo(20);
        expect(offset.y).toBeCloseTo(20);
    });

    it("keeps markers animating while panning and zooming, and moves them to the new scale", () => {
        const referencePoint = new LatLng({ lat: 1, lng: 2 });
        const view = new HtmlMarkerView(referencePoint);
        const marker = createMarker();
        const markerRoot = marker.getRootElement();
        const parent = document.createElement("div");
        view.attach(parent);
        view.addMarker(marker);
        view.draw(new FakeProjection(10, 0));
        const newPosition = new LatLng({ lat: 3, lng: 5 });
        marker.setPosition(newPosition);

        view.draw(new FakeProjection(10, 100));
        const viewRoot = getViewRoot(parent);
        expect(viewRoot.style.left).toBe("120px");
        expect(markerRoot.style.transition).toBe("all 500ms linear");
        expect(getPixelOffset(marker, viewRoot).x).toBeCloseTo(30);
        const { left } = markerRoot.style;

        view.draw(new FakeProjection(20, 100));
        expect(getPixelOffset(marker, viewRoot).x).toBeCloseTo(60);
        expect(markerRoot.style.transition).toBe("all 500ms linear");
        expect(markerRoot.style.left).toBe(left);
    });
});
