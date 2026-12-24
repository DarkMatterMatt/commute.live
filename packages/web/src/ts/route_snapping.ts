import { binarySearch, defaultProjection, getClosestLatLngOnPolyline, type LatLng, type LatLngPoint } from "@commutelive/common";

/** Snap location to route if within this many meters */
const VEHICLE_SNAP_THRESHOLD = 50;

/** Snap bearing to route if within this many degrees */
const VEHICLE_SNAP_BEARING_THRESHOLD = 30;

export interface ShapePoint extends LatLngPoint {
    dist: number
}

/**
 * Adds each point's map coordinates and distance along the polyline, for snapping vehicles to it.
 */
export function createSnapPolyline(polyline: LatLng[]): ShapePoint[] {
    const snapPolyline: ShapePoint[] = [];
    let dist = 0;
    for (let i = 1; i < polyline.length; i++) {
        const p1 = polyline[i - 1];
        const p2 = polyline[i];
        dist += defaultProjection.getDistBetweenLatLngs(p1, p2);
        snapPolyline.push({
            ...p1,
            ...defaultProjection.fromLatLngToPoint(p1),
            dist,
        });
    }
    return snapPolyline;
}

export function findLatLngAtDist(snapPolyline: ShapePoint[], targetDist: number): LatLng {
    if (targetDist < snapPolyline[0].dist) {
        const [{ lat, lng }] = snapPolyline;
        return { lat, lng };
    }
    if (targetDist > snapPolyline[snapPolyline.length - 1].dist) {
        const { lat, lng } = snapPolyline[snapPolyline.length - 1];
        return { lat, lng };
    }

    // search the shape for the target distance
    const result = binarySearch(snapPolyline.map(p => p.dist), targetDist);
    if (result.found !== -1) {
        const { lat, lng } = snapPolyline[result.found];
        return { lat, lng };
    }

    const below = snapPolyline[result.below];
    const above = snapPolyline[result.above];
    const fTo = (targetDist - below.dist) / (above.dist - below.dist);

    // lat/lng can be linearly interpolated for small distances
    return {
        lat: below.lat + ((above.lat - below.lat) * fTo),
        lng: below.lng + ((above.lng - below.lng) * fTo),
    };
}

function absDegreesBetweenBearings(b1: number, b2: number): number {
    const diff = Math.abs(b1 - b2);
    return Math.min(diff, 360 - diff);
}

/**
 * Moves a nearby vehicle onto the route, and points it along the route
 * unless it's heading another way.
 */
export function snapPositionAndBearing(
    snapPolyline: ShapePoint[],
    position: LatLng,
    bearing: null | number,
): { position: LatLng, bearing: null | number } {
    // snap position to route
    const snapPosition = getClosestLatLngOnPolyline(snapPolyline, position);
    const distance = defaultProjection.getDistBetweenLatLngs(position, snapPosition);
    if (distance <= VEHICLE_SNAP_THRESHOLD) {
        position = snapPosition;

        const lastPointDist = snapPolyline[snapPosition.i - 1].dist;
        const nextPointDist = snapPolyline[snapPosition.i].dist;
        const dist = lastPointDist + ((nextPointDist - lastPointDist) * snapPosition.fTo);

        // calculate bearing along route
        const behind = findLatLngAtDist(snapPolyline, dist - 10);
        const ahead = findLatLngAtDist(snapPolyline, dist + 20);
        const snapBearing = defaultProjection.getBearingBetweenLatLngs(behind, ahead);
        if (bearing == null
                || absDegreesBetweenBearings(snapBearing, bearing) < VEHICLE_SNAP_BEARING_THRESHOLD) {
            bearing = snapBearing;
        }
    }
    return { position, bearing };
}
