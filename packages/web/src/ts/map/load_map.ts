import type { MapAdapter, MapOptions } from "./map_adapter";

export async function loadMapLibrary(googleMapsKey: string): Promise<(options: MapOptions) => MapAdapter> {
    await loadGoogleMapsApi(googleMapsKey);
    // HtmlMarkerView extends a Google Maps class, so it can only be imported after the API loads
    const { GoogleMapAdapter } = await import("./google_map");
    return options => new GoogleMapAdapter(options);
}

const GOOGLE_MAPS_CALLBACK = "commuteLiveGoogleMapsLoaded";

type Window_ = Window & { [GOOGLE_MAPS_CALLBACK]?: () => void };

function loadGoogleMapsApi(key: string): Promise<void> {
    const window_: Window_ = window;

    return new Promise((resolve, reject) => {
        window_[GOOGLE_MAPS_CALLBACK] = () => {
            delete window_[GOOGLE_MAPS_CALLBACK];
            resolve();
        };

        const script = document.createElement("script");
        const params = new URLSearchParams({ callback: GOOGLE_MAPS_CALLBACK, key });
        script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
        script.async = true;
        script.addEventListener("error", () => {
            delete window_[GOOGLE_MAPS_CALLBACK];
            reject(new Error("Google Maps failed to load"));
        });
        document.head.appendChild(script);
    });
}
