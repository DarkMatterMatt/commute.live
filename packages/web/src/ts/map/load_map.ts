import type { MapAdapter, MapOptions } from "./map_adapter";

export async function loadMapLibrary(googleMapsKey: string): Promise<(options: MapOptions) => MapAdapter> {
    await loadGoogleMapsApi(googleMapsKey);
    // HtmlMarkerView extends a Google Maps class, so it can only be imported after the API loads
    const { GoogleMapAdapter } = await import("./google_map");
    return options => new GoogleMapAdapter(options);
}

const GOOGLE_MAPS_CALLBACK = "commuteLiveGoogleMapsLoaded";

function loadGoogleMapsApi(key: string): Promise<void> {
    return new Promise((resolve, reject) => {
        Object.assign(window, {
            [GOOGLE_MAPS_CALLBACK]: () => {
                Reflect.deleteProperty(window, GOOGLE_MAPS_CALLBACK);
                resolve();
            },
        });

        const script = document.createElement("script");
        const params = new URLSearchParams({ callback: GOOGLE_MAPS_CALLBACK, key });
        script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
        script.async = true;
        script.addEventListener("error", () => {
            Reflect.deleteProperty(window, GOOGLE_MAPS_CALLBACK);
            reject(new Error("Google Maps failed to load"));
        });
        document.head.appendChild(script);
    });
}
