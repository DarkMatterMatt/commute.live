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
