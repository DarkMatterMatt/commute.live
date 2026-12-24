import { describe, expect, it } from "vitest";
import { createSnapPolyline, findLatLngAtDist, snapPositionAndBearing } from "../route_snapping";
import { nx1Polyline } from "./fixtures/nx1_polyline";

// a straight, southbound stretch of the NX1 polyline (direction 0), captured on 2026-12-22 from
// https://api.commute.live/v3/routes?fields=polylines&routeIds=NZL_AKL%7CNX1
const snapPolyline = createSnapPolyline(nx1Polyline);
const ROUTE_BEARING = 175;

/** About 20 m at Auckland's latitude. */
const TWENTY_METRES_OF_LNG = 0.000224;

const midpoint = {
    lat: (nx1Polyline[1].lat + nx1Polyline[2].lat) / 2,
    lng: (nx1Polyline[1].lng + nx1Polyline[2].lng) / 2,
};

describe("snapPositionAndBearing", () => {
    it("moves a vehicle within 50 m onto the route and points it along the route", () => {
        const position = { lat: midpoint.lat, lng: midpoint.lng + TWENTY_METRES_OF_LNG };

        const snapped = snapPositionAndBearing(snapPolyline, position, null);

        expect(snapped.position.lat).toBeCloseTo(midpoint.lat, 4);
        expect(snapped.position.lng).toBeCloseTo(midpoint.lng, 4);
        expect(snapped.bearing).toBeCloseTo(ROUTE_BEARING, 0);
    });

    it("leaves a vehicle further than 50 m away unchanged", () => {
        const position = { lat: midpoint.lat, lng: midpoint.lng + (3 * TWENTY_METRES_OF_LNG) };

        const snapped = snapPositionAndBearing(snapPolyline, position, 90);

        expect(snapped).toEqual({ position, bearing: 90 });
    });

    it("replaces a bearing within 30° of the route with the route's bearing", () => {
        const snapped = snapPositionAndBearing(snapPolyline, midpoint, ROUTE_BEARING - 20);

        expect(snapped.bearing).toBeCloseTo(ROUTE_BEARING, 0);
    });

    it("keeps a bearing pointing the other way", () => {
        const snapped = snapPositionAndBearing(snapPolyline, midpoint, 355);

        expect(snapped.bearing).toBe(355);
    });
});

describe("findLatLngAtDist", () => {
    it("returns the first point for distances before the start", () => {
        const [{ lat, lng }] = snapPolyline;

        expect(findLatLngAtDist(snapPolyline, 0)).toEqual({ lat, lng });
    });

    it("returns the last point for distances after the end", () => {
        const { lat, lng } = snapPolyline[snapPolyline.length - 1];

        expect(findLatLngAtDist(snapPolyline, 10_000)).toEqual({ lat, lng });
    });

    it("interpolates between the points either side of the distance", () => {
        const [, below, above] = snapPolyline;

        const latLng = findLatLngAtDist(snapPolyline, (below.dist + above.dist) / 2);

        expect(latLng.lat).toBeCloseTo((below.lat + above.lat) / 2, 10);
        expect(latLng.lng).toBeCloseTo((below.lng + above.lng) / 2, 10);
    });
});
