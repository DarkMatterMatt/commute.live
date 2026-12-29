import { UnreachableError } from "@commutelive/common";
import type { MapOptions, MapProvider, MapView } from "./map";

export async function loadMapLibrary(
    provider: MapProvider,
    googleMapsKey: string,
): Promise<(options: MapOptions) => MapView> {
    switch (provider) {
        case "google": {
            await loadGoogleMapsApi(googleMapsKey);
            // Its marker overlay extends a Google Maps class, so import it after the API loads
            const { GoogleMapAdapter } = await import("./google_maps/adapter");
            return options => new GoogleMapAdapter(options);
        }
        case "maplibre": {
            // some devices don't have WebGL2, which MapLibre needs
            if (document.createElement("canvas").getContext("webgl2") == null) {
                return loadMapLibrary("google", googleMapsKey);
            }
            const { MapLibreMapAdapter } = await import("./maplibre/adapter");
            return options => new MapLibreMapAdapter(options);
        }
        default:
            throw new UnreachableError(provider);
    }
}

const GOOGLE_MAPS_CALLBACK = "googleMapsLoaded";

type Window_ = Window & { [GOOGLE_MAPS_CALLBACK]?: () => void };

function loadGoogleMapsApi(key: string): Promise<void> {
    const window_: Window_ = window;

    return new Promise((resolve, reject) => {
        window_[GOOGLE_MAPS_CALLBACK] = () => {
            window_[GOOGLE_MAPS_CALLBACK] = undefined;
            resolve();
        };

        const script = document.createElement("script");
        const params = new URLSearchParams({ callback: GOOGLE_MAPS_CALLBACK, key });
        script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
        script.async = true;
        script.addEventListener("error", () => {
            window_[GOOGLE_MAPS_CALLBACK] = undefined;
            reject(new Error("Google Maps failed to load"));
        });
        document.head.appendChild(script);
    });
}
