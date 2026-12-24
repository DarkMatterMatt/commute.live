import { type Id, type LatLng, type LiveVehicle, Preconditions, type StrOrNull } from "@commutelive/common";
import type Api from "./api";
import type { MapAdapter, MapPolyline } from "./map/map_adapter";
import { createSnapPolyline, type ShapePoint, snapPositionAndBearing } from "./route_snapping";
import type { MarkerType } from "./types";
import VehicleMarker from "./vehicle_marker";

interface RouteOptions {
    map: MapAdapter;
    type: Route["type"];
    color: string;
    active?: boolean;
    longName: Route["longName"];
    id: Route["id"];
    markerType: MarkerType;
    shortName: Route["shortName"];
    animateMarkerPosition: boolean;
    showTransitRoutes: boolean;
    snapToRoute: boolean;
    api: Api;
}

type PolylineOrNull = MapPolyline | null;

class Route {
    private readonly map: MapAdapter;

    private readonly type: number;

    private color: string;

    private active = false;

    public readonly id: Id;

    public readonly longName: string;

    private markerType: MarkerType;

    public readonly shortName: string;

    private polylines: [PolylineOrNull, PolylineOrNull, PolylineOrNull, PolylineOrNull] | null = null;

    private animateMarkerPosition: boolean;

    private showTransitRoutes: boolean;

    private snapPolylines: [ShapePoint[] | null, ShapePoint[] | null] | null = null;

    private snapToRoute: boolean;

    private readonly api: Api;

    private readonly vehicleMarkers = new Map<string, VehicleMarker>();

    public static getLongName(longNames: [StrOrNull, StrOrNull]) {
        // find best long name, take the first alphabetically if both are specified
        if (longNames[0] && longNames[1]) {
            return longNames[0].localeCompare(longNames[1]) < 0 ? longNames[0] : longNames[1];
        }
        else if (longNames[0]) {
            return longNames[0];
        }
        else if (longNames[1]) {
            return longNames[1];
        }
        throw new Error("No longNames provided");
    }

    public constructor(o: RouteOptions) {
        this.map = o.map;
        this.type = o.type;
        this.color = o.color;
        this.longName = o.longName;
        this.id = o.id;
        this.markerType = o.markerType;
        this.shortName = o.shortName;
        this.animateMarkerPosition = o.animateMarkerPosition;
        this.showTransitRoutes = o.showTransitRoutes;
        this.snapToRoute = o.snapToRoute;
        this.api = o.api;
    }

    private snapPositionAndBearing(
        position: LatLng,
        bearing: null | number,
        directionId: null | number,
    ): { position: LatLng, bearing: null | number } {
        if (!this.snapToRoute || directionId == null) {
            return { position, bearing };
        }

        const snapPolyline = this.snapPolylines?.[directionId];
        if (snapPolyline == null) {
            console.warn("No snap polyline for direction", this.id, directionId);
            return { position, bearing };
        }

        return snapPositionAndBearing(snapPolyline, position, bearing);
    }

    public removeVehicle(markerOrId: VehicleMarker | string): void {
        const marker = typeof markerOrId === "string" ? this.vehicleMarkers.get(markerOrId) : markerOrId;
        if (marker == null) {
            return;
        }
        this.map.markerView.removeMarker(marker);
        this.vehicleMarkers.delete(marker.getId());
        marker.destroy();
    }

    public showVehicle(v: LiveVehicle): void {
        if (!this.active) {
            console.warn("Route is not active", this.id, v);
            return;
        }
        const { vehicleId: id } = v;
        if (id == null) {
            console.warn("Vehicle is missing identifier", v);
            return;
        }
        if (v.position == null) {
            console.warn("Vehicle update does not contain a position", v);
            return;
        }

        let marker = this.vehicleMarkers.get(id);
        if (marker == null) {
            marker = new VehicleMarker({
                id,
                color: this.color,
                onExpiry: () => this.removeVehicle(id),
                animatePosition: this.animateMarkerPosition,
                transitType: this.type,
                markerType: this.markerType,
            });
            this.vehicleMarkers.set(id, marker);
            this.map.markerView.addMarker(marker);
        }

        const { position, bearing } = this.snapPositionAndBearing(v.position, v.bearing ?? null, v.directionId ?? null);

        marker.updateLiveData({
            lastUpdated: v.lastUpdated ?? Date.now(),
            position,
            bearing,
        });
    }

    public setColor(color: string): void {
        if (color === this.color) {
            return;
        }
        this.color = color;

        this.polylines?.[2]?.setColor(color);
        this.polylines?.[3]?.setColor(color);
        this.vehicleMarkers.forEach(m => m.setColor(color));
    }

    public setMarkerIconType(type: MarkerType): void {
        this.vehicleMarkers.forEach(m => m.setMarkerIconType(type));
    }

    public setAnimatePosition(animate: boolean): void {
        if (animate === this.animateMarkerPosition) {
            return;
        }
        this.animateMarkerPosition = animate;

        this.vehicleMarkers.forEach(m => m.setAnimatePosition(animate));
    }

    public async setShowTransitRoutes(show: boolean): Promise<void> {
        if (!this.active || show === this.showTransitRoutes) {
            return;
        }
        this.showTransitRoutes = show;

        if (show) {
            await this.loadPolylines();
        }
        else {
            this.polylines?.forEach(p => p?.remove());
            this.polylines = null;
        }
    }

    public async setSnapToRoute(shouldSnap: boolean): Promise<void> {
        if (shouldSnap === this.snapToRoute) {
            return;
        }
        this.snapToRoute = shouldSnap;

        if (shouldSnap && this.snapPolylines == null) {
            await this.loadPolylines();
        }

        // TODO: snap/un-snap existing positions, rather than waiting for new data
    }

    public async loadVehicles(): Promise<void> {
        this.api.subscribe(this.id);
        const { vehicles } = await this.api.queryRoute(this.id, ["vehicles"]);
        Preconditions.assert(vehicles != null, `No vehicles found for route ${this.id}`);
        vehicles.map(v => this.showVehicle(v));
    }

    public async loadPolylines(): Promise<void> {
        if (!this.showTransitRoutes && !this.snapToRoute) {
            return;
        }

        if (this.snapPolylines == null) {
            const { polylines } = await this.api.queryRoute(this.id, ["polylines"]);
            Preconditions.assert(polylines != null, `No polylines found for route ${this.shortName}`);
            this.snapPolylines = [null, null];

            for (const directionId of [0, 1] as const) {
                const polyline = polylines[directionId];
                if (polyline == null) {
                    continue;
                }

                this.snapPolylines[directionId] = createSnapPolyline(polyline);
            }
        }

        if (this.showTransitRoutes && this.polylines == null) {
            const opacity = 0.7;
            const { map, color } = this;
            const [p0, p1] = this.snapPolylines;

            this.polylines = [
                // background line, so the path isn't affected by the map colour
                p0 && map.addPolyline({ path: p0, color: "black", opacity: undefined, zIndex: undefined }),
                p1 && map.addPolyline({ path: p1, color: "white", opacity: undefined, zIndex: undefined }),

                // route line, semi-transparent so it's obvious when they overlap
                p0 && map.addPolyline({ path: p0, color, opacity, zIndex: 11 }),
                p1 && map.addPolyline({ path: p1, color, opacity, zIndex: 12 }),
            ];
        }
    }

    public async activate(): Promise<void> {
        if (this.active) {
            return;
        }
        this.active = true;

        await this.loadPolylines();
        await this.loadVehicles();
    }

    public deactivate(): void {
        if (!this.active) {
            return;
        }
        this.active = false;
        this.api.unsubscribe(this.id);

        this.polylines?.forEach(p => p?.remove());
        this.polylines = null;

        this.vehicleMarkers.forEach(m => this.removeVehicle(m));
    }

    public isActive(): boolean {
        return this.active;
    }

    public getColor(): string {
        return this.color;
    }
}

export default Route;
