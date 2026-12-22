/**
 * Stand-ins for the parts of the Google Maps API that the app constructs.
 */
class FakePoint implements google.maps.Point {
    public constructor(public x: number, public y: number) {}

    public equals(other: google.maps.Point | null): boolean {
        return other != null && other.x === this.x && other.y === this.y;
    }

    public toString(): string {
        return `(${this.x}, ${this.y})`;
    }
}

class FakeSize implements google.maps.Size {
    public constructor(public width: number, public height: number) {}

    public equals(other: google.maps.Size | null): boolean {
        return other != null && other.width === this.width && other.height === this.height;
    }

    public toString(): string {
        return `(${this.width}, ${this.height})`;
    }
}

class FakeLatLng implements google.maps.LatLng {
    public constructor(private readonly latitude: number, private readonly longitude: number) {}

    public equals(other: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined): boolean {
        if (other == null) {
            return false;
        }
        const { lat, lng } = "toJSON" in other ? other.toJSON() : other;
        return lat === this.latitude && lng === this.longitude;
    }

    public lat(): number {
        return this.latitude;
    }

    public lng(): number {
        return this.longitude;
    }

    public toJSON(): google.maps.LatLngLiteral {
        return { lat: this.latitude, lng: this.longitude };
    }

    public toString(): string {
        return `(${this.latitude}, ${this.longitude})`;
    }

    public toUrlValue(): string {
        return `${this.latitude},${this.longitude}`;
    }
}

export const fakeGoogleMaps = {
    LatLng: FakeLatLng,
    Point: FakePoint,
    Size: FakeSize,
};
