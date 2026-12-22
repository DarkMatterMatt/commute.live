import { describe, expect, it } from "vitest";
import { type MapCanvasProjection, ShiftedMapCanvasProjection } from "../ShiftedMapCanvasProjection";

/**
 * Maps 1 degree to 10 pixels, with the origin at 0° latitude and longitude.
 */
class FakeProjection implements MapCanvasProjection {
    public fromContainerPixelToLatLng(pixel: google.maps.Point): google.maps.LatLng {
        return new google.maps.LatLng(pixel.y / 10, pixel.x / 10);
    }

    public fromDivPixelToLatLng(pixel: google.maps.Point): google.maps.LatLng {
        return new google.maps.LatLng(pixel.y / 10, pixel.x / 10);
    }

    public fromLatLngToContainerPixel(latLng: google.maps.LatLng): google.maps.Point {
        return new google.maps.Point(latLng.lng() * 10, latLng.lat() * 10);
    }

    public fromLatLngToDivPixel(latLng: google.maps.LatLng): google.maps.Point {
        return new google.maps.Point(latLng.lng() * 10, latLng.lat() * 10);
    }
}

describe("ShiftedMapCanvasProjection", () => {
    it("moves pixels from the projection by the offset", () => {
        const proj = new ShiftedMapCanvasProjection(new FakeProjection(), 100, 200);

        const pixel = proj.fromLatLngToDivPixel(new google.maps.LatLng(30, 40));

        expect(pixel).toEqual(new google.maps.Point(200, 200));
    });

    it("moves pixels back before converting them to coordinates", () => {
        const proj = new ShiftedMapCanvasProjection(new FakeProjection(), 100, 200);

        const latLng = proj.fromDivPixelToLatLng(new google.maps.Point(200, 200));

        expect(latLng.toJSON()).toEqual({ lat: 30, lng: 40 });
    });

    it("uses the new offset after an update", () => {
        const proj = new ShiftedMapCanvasProjection(new FakeProjection(), 100, 200);

        proj.update(new FakeProjection(), 0, 0);

        const pixel = proj.fromLatLngToContainerPixel(new google.maps.LatLng(30, 40));
        expect(pixel).toEqual(new google.maps.Point(400, 300));
    });

    it("is invalid until it has a projection", () => {
        const proj = new ShiftedMapCanvasProjection(null, 0, 0);

        expect(proj.isValid()).toBe(false);
        expect(() => proj.fromLatLngToDivPixel(new google.maps.LatLng(0, 0))).toThrow();
    });
});
