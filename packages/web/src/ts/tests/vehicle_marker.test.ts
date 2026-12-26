import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Point } from "../geometry";
import VehicleMarker from "../vehicle_marker";

const NOW = new Date("2026-12-22T09:00:00Z").getTime();
const POSITION = { lat: -36.8484, lng: 174.7633 };

function createMarker(onExpiry: () => void = () => {}): VehicleMarker {
    return new VehicleMarker({
        id: "NZL_AKL|70",
        color: "#E94537",
        onExpiry,
        markerType: "pointyCircle",
        animatePosition: false,
        transitType: 3,
    });
}

describe("VehicleMarker", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(NOW);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("expires 150 seconds after the data was last updated", () => {
        const onExpiry = vi.fn();
        const marker = createMarker(onExpiry);

        marker.updateLiveData({ position: POSITION, lastUpdated: NOW - 20_000, bearing: 90 });

        vi.advanceTimersByTime(130_000 - 1);
        expect(onExpiry).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(onExpiry).toHaveBeenCalledOnce();
    });

    it("restarts the expiry when newer data arrives", () => {
        const onExpiry = vi.fn();
        const marker = createMarker(onExpiry);
        marker.updateLiveData({ position: POSITION, lastUpdated: NOW, bearing: 90 });
        vi.advanceTimersByTime(100_000);

        marker.updateLiveData({ position: POSITION, lastUpdated: Date.now(), bearing: 90 });

        vi.advanceTimersByTime(150_000 - 1);
        expect(onExpiry).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(onExpiry).toHaveBeenCalledOnce();
    });

    it("doesn't fade the icon before the marker is added", () => {
        const marker = createMarker();

        marker.updateLiveData({ position: POSITION, lastUpdated: NOW - 10_000, bearing: 90 });
        vi.advanceTimersByTime(100);

        const icon = marker.getHtmlElement();
        expect(icon.style.transitionDelay).toBe("");
        expect(icon.style.opacity).toBe("1");
    });

    it("fades the icon once the marker is added, after 30 seconds less the data's age", () => {
        const marker = createMarker();
        marker.updateLiveData({ position: POSITION, lastUpdated: NOW - 10_000, bearing: 90 });

        marker.onAdd();

        const icon = marker.getHtmlElement();
        expect(icon.style.transitionProperty).toBe("opacity");
        expect(icon.style.transitionDelay).toBe("20000ms");
        expect(icon.style.transitionDuration).toBe("90000ms");
        expect(icon.style.opacity).toBe("1");
        vi.advanceTimersByTime(100);
        expect(icon.style.opacity).toBe("0.3");
    });

    it("fades the new icon when data arrives for a marker that's already added", () => {
        const marker = createMarker();
        marker.onAdd();

        marker.updateLiveData({ position: POSITION, lastUpdated: NOW - 10_000, bearing: 90 });
        const icon = marker.getHtmlElement();
        expect(icon.style.opacity).toBe("1");
        vi.advanceTimersByTime(100);

        // the fade starts two animation frames later, when the data is a few milliseconds older
        expect(Number.parseInt(icon.style.transitionDelay, 10)).toBeCloseTo(20_000, -2);
        expect(icon.style.opacity).toBe("0.3");
    });

    it("keeps fading when the map moves the marker", () => {
        const marker = createMarker();
        document.createElement("div").append(marker.getRootElement());
        marker.setFromLatLngToDivPixelProvider(() => () => new Point({ x: 0, y: 0 }));
        marker.onAdd();
        marker.updateLiveData({ position: POSITION, lastUpdated: NOW - 10_000, bearing: 90 });
        vi.advanceTimersByTime(100);

        marker.reposition();

        expect(marker.getHtmlElement().style.opacity).toBe("0.3");
    });
});
