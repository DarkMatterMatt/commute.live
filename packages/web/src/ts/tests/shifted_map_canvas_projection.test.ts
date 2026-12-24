import { describe, expect, it } from "vitest";
import { LatLng, Point } from "../geometry";
import { type MapCanvasProjection, ShiftedMapCanvasProjection } from "../shifted_map_canvas_projection";

/**
 * Maps 1 degree to 10 pixels, with the origin at 0° latitude and longitude.
 */
class FakeProjection implements MapCanvasProjection {
    public fromLatLngToDivPixel(latLng: LatLng): Point {
        return new Point({ x: latLng.lng * 10, y: latLng.lat * 10 });
    }
}

describe("ShiftedMapCanvasProjection", () => {
    it("moves pixels from the projection by the offset", () => {
        const proj = new ShiftedMapCanvasProjection(new FakeProjection(), 100, 200);

        const pixel = proj.fromLatLngToDivPixel(new LatLng({ lat: 30, lng: 40 }));

        expect(pixel).toEqual(new Point({ x: 200, y: 200 }));
    });

    it("uses the new offset after an update", () => {
        const proj = new ShiftedMapCanvasProjection(new FakeProjection(), 100, 200);

        proj.update(new FakeProjection(), 0, 0);

        const pixel = proj.fromLatLngToDivPixel(new LatLng({ lat: 30, lng: 40 }));
        expect(pixel).toEqual(new Point({ x: 400, y: 300 }));
    });

    it("is invalid until it has a projection", () => {
        const proj = new ShiftedMapCanvasProjection(null, 0, 0);

        expect(proj.isValid()).toBe(false);
        expect(() => proj.fromLatLngToDivPixel(new LatLng({ lat: 0, lng: 0 }))).toThrow();
    });
});
