import { describe, expect, it } from "vitest";
import { LatLng, Point, Size } from "../geometry";
import HtmlMarker, { type HtmlMarkerOptions } from "../html_marker";

/**
 * Maps 1 degree to 10%, with the origin at 0° latitude and longitude.
 */
function fromLatLngToPercent(latLng: LatLng): Point {
    return new Point({ x: latLng.lng * 10, y: latLng.lat * 10 });
}

function createMarker(opts: Partial<HtmlMarkerOptions> = {}): HtmlMarker {
    return new HtmlMarker({
        id: "marker",
        elem: document.createElement("div"),
        position: new LatLng({ lat: 3, lng: 4 }),
        ...opts,
    });
}

function addToMap(marker: HtmlMarker): void {
    document.createElement("div").append(marker.getRootElement());
    marker.setFromLatLngToPercentProvider(() => fromLatLngToPercent);
}

describe("HtmlMarker", () => {
    it("positions the marker at the projected percentage minus the anchor point in pixels", () => {
        const marker = createMarker({ anchorPoint: new Point({ x: 5, y: 8 }) });
        addToMap(marker);

        marker.draw();

        const { left, top, marginLeft, marginTop } = marker.getRootElement().style;
        expect({ left, top }).toEqual({ left: "40%", top: "30%" });
        expect({ marginLeft, marginTop }).toEqual({ marginLeft: "-5px", marginTop: "-8px" });
    });

    it("isn't positioned until it has a parent node and a projection", () => {
        const marker = createMarker();
        const root = marker.getRootElement();

        marker.setFromLatLngToPercentProvider(() => fromLatLngToPercent);
        marker.draw();
        expect(root.style.left).toBe("");

        document.createElement("div").append(root);
        marker.setFromLatLngToPercentProvider(() => null);
        marker.draw();
        expect(root.style.left).toBe("");

        marker.setFromLatLngToPercentProvider(() => fromLatLngToPercent);
        marker.draw();
        expect(root.style.left).toBe("40%");
    });

    it("applies the opacity and size to the element", () => {
        const elem = document.createElement("div");
        const marker = createMarker({ elem, opacity: 0.5, size: new Size({ width: 20, height: 30 }) });
        addToMap(marker);

        marker.draw();

        expect(elem.style.opacity).toBe("0.5");
        expect(elem.style.width).toBe("20px");
        expect(elem.style.height).toBe("30px");
    });

    it("animates movement only when smooth movement is on", () => {
        const marker = createMarker({ smoothMovementDuration: 500, smoothMovementEasing: "linear" });
        const root = marker.getRootElement();
        addToMap(marker);

        marker.draw(false);
        expect(root.style.transition).toBe("");
        expect(root.style.transitionProperty).toBe("");

        marker.draw();
        expect(root.style.transition).toBe("all 500ms linear");
        expect(root.style.transitionProperty).toBe("top, left");
    });

    it("doesn't animate movement when the smooth movement duration is 0", () => {
        const marker = createMarker({ smoothMovementDuration: 0 });
        addToMap(marker);

        marker.draw();

        expect(marker.getRootElement().style.transition).toBe("");
    });

    it("doesn't redraw when the position is unchanged", () => {
        const marker = createMarker();
        const root = marker.getRootElement();
        addToMap(marker);
        marker.draw();
        marker.setFromLatLngToPercentProvider(() => latLng => new Point({ x: latLng.lng, y: latLng.lat }));

        marker.setPosition(new LatLng({ lat: 3, lng: 4 }));
        expect(root.style.left).toBe("40%");

        marker.setPosition(new LatLng({ lat: 3, lng: 5 }));
        expect(root.style.left).toBe("5%");
    });
});
