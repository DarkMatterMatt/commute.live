export function toSimpleType(transitType: number): 2 | 3 | 4 {
    // see https://developers.google.com/transit/gtfs/reference/extended-route-types
    if (transitType === 0) {
        // tram/light rail
        return 2;
    }
    if (transitType === 1) {
        // subway/underground rail
        return 2;
    }
    if (transitType === 2 || transitType === 3 || transitType === 4) {
        // already a simple type
        return transitType;
    }
    if (transitType === 5) {
        // cable tram
        return 2;
    }
    if (transitType === 11) {
        // trolleybus
        return 3;
    }
    if (transitType === 12) {
        // monorail
        return 2;
    }
    if (100 <= transitType && transitType < 200) {
        // rail
        return 2;
    }
    if (200 <= transitType && transitType < 300) {
        // coach
        return 3;
    }
    if (400 <= transitType && transitType < 500) {
        // urban railway
        return 2;
    }
    if (700 <= transitType && transitType < 800) {
        // bus
        return 3;
    }
    if (800 <= transitType && transitType < 900) {
        // trolleybus
        return 3;
    }
    if (900 <= transitType && transitType < 1000) {
        // tram
        return 2;
    }
    if (1200 <= transitType && transitType < 1300) {
        // ferry
        return 4;
    }
    throw new Error(`Unknown transit type: ${transitType}`);
}
