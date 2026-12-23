export class LatLng {
    public readonly lat: number;

    public readonly lng: number;

    public constructor({ lat, lng }: { lat: number; lng: number }) {
        this.lat = lat;
        this.lng = lng;
    }

    public equals(other: LatLng): boolean {
        return this.lat === other.lat && this.lng === other.lng;
    }
}

export class Point {
    public readonly x: number;

    public readonly y: number;

    public constructor({ x, y }: { x: number; y: number }) {
        this.x = x;
        this.y = y;
    }

    public equals(other: Point): boolean {
        return this.x === other.x && this.y === other.y;
    }
}

export class Size {
    public readonly width: number;

    public readonly height: number;

    public constructor({ width, height }: { width: number; height: number }) {
        this.width = width;
        this.height = height;
    }

    public equals(other: Size): boolean {
        return this.width === other.width && this.height === other.height;
    }
}
