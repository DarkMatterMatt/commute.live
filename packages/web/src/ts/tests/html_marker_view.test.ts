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

describe("HtmlMarkerView", () => {
    it("positions markers relative to the reference point", () => {
        const referencePoint = new LatLng({ lat: 1, lng: 2 });
        const view = new HtmlMarkerView(referencePoint);
        const marker = createMarker();
        const parent = document.createElement("div");
        view.attach(parent);
        view.addMarker(marker);

        view.draw(new FakeProjection(10, 0));

        const viewRoot = parent.firstElementChild;
        Preconditions.assert(viewRoot instanceof HTMLElement);
        expect(viewRoot.contains(marker.getRootElement())).toBe(true);
        expect(viewRoot.style.left).toBe("20px");
        expect(viewRoot.style.top).toBe("10px");
        expect(marker.getRootElement().style.left).toBe("20px");
        expect(marker.getRootElement().style.top).toBe("20px");
    });

    it("keeps markers animating while panning, and redraws them after zooming", () => {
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
        const viewRoot = parent.firstElementChild;
        Preconditions.assert(viewRoot instanceof HTMLElement);
        expect(viewRoot.style.left).toBe("120px");
        expect(markerRoot.style.transition).toBe("all 500ms linear");
        expect(markerRoot.style.left).toBe("30px");

        view.draw(new FakeProjection(20, 100));
        expect(markerRoot.style.transition).toBe("");
        expect(markerRoot.style.left).toBe("60px");
    });
});
