import { Preconditions } from "@commutelive/common";
import { type LatLng, Point } from "./geometry";

export interface MapCanvasProjection {
    fromLatLngToDivPixel(latLng: LatLng): Point
}

export class CheckedMapCanvasProjection implements MapCanvasProjection {
    constructor(
        private readonly proj: google.maps.MapCanvasProjection,
    ) {}

    public readonly fromLatLngToDivPixel = (latLng: LatLng): Point =>
        new Point(Preconditions.checkExists(this.proj.fromLatLngToDivPixel(latLng)));

    public readonly getWorldWidth = (): number =>
        Preconditions.checkExists(this.proj.getWorldWidth());
}

export class ShiftedMapCanvasProjection implements MapCanvasProjection {
    constructor(
        private proj: MapCanvasProjection | null,
        private top: number,
        private left: number,
    ) {}

    public readonly isValid = (): boolean => this.proj != null;

    public readonly update = (proj: MapCanvasProjection, top: number, left: number): void => {
        this.proj = proj;
        this.top = top;
        this.left = left;
    };

    public readonly fromLatLngToDivPixel = (latLng: LatLng): Point => {
        const pixel = Preconditions.checkExists(this.proj).fromLatLngToDivPixel(latLng);
        return new Point({ x: pixel.x - this.left, y: pixel.y - this.top });
    };
}
