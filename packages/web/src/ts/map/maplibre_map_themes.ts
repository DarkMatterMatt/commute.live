import type { Map as MapLibreMap } from "maplibre-gl";

interface MapStyle {
    url: string;
    /** Hidden in the simple map, as Google hides neighbourhood labels and transit lines. */
    simpleHiddenLayers: string[];
    /** Points of interest, which the simple map limits to parks, as Google's simple theme does. */
    poiLayers: string[];
}

const light: MapStyle = {
    url: "https://tiles.openfreemap.org/styles/liberty",
    simpleHiddenLayers: [
        "label_other",
        ...["tunnel", "road", "bridge"].flatMap(prefix => ["major", "transit"].flatMap(kind => [
            `${prefix}_${kind}_rail`,
            `${prefix}_${kind}_rail_hatching`,
        ])),
    ],
    poiLayers: ["poi_r1", "poi_r7", "poi_r20"],
};

const dark: MapStyle = {
    url: "https://tiles.openfreemap.org/styles/dark",
    simpleHiddenLayers: [
        "place_other",
        "place_suburb",
        "railway",
        "railway_dashline",
        "railway_minor",
        "railway_minor_dashline",
        "railway_transit",
        "railway_transit_dashline",
    ],
    poiLayers: [],
};

const PARKS_ONLY: NonNullable<Parameters<MapLibreMap["setFilter"]>[1]> = ["==", ["get", "class"], "park"];

/** Free OpenStreetMap vector tiles that need no key: https://openfreemap.org */
export function getStyle(darkMode: boolean): MapStyle {
    return darkMode ? dark : light;
}

/** The simple map keeps park labels, as Google's does, by showing these parks-only copies. */
export function addParkLayers(map: MapLibreMap, style: MapStyle): void {
    for (const id of style.poiLayers) {
        const layer = map.getStyle().layers.find(l => l.id === id);
        if (layer?.type === "symbol") {
            map.addLayer({
                ...layer,
                id: parkLayerId(id),
                filter: PARKS_ONLY,
                layout: { ...layer.layout, visibility: "none" },
            }, id);
        }
    }
}

export function setSimpleFeatures(map: MapLibreMap, style: MapStyle, simple: boolean): void {
    for (const id of [...style.simpleHiddenLayers, ...style.poiLayers]) {
        setLayerVisible(map, id, !simple);
    }
    for (const id of style.poiLayers) {
        setLayerVisible(map, parkLayerId(id), simple);
    }
}

function setLayerVisible(map: MapLibreMap, id: string, visible: boolean): void {
    if (map.getLayer(id) != null) {
        map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
    }
}

function parkLayerId(poiLayerId: string): string {
    return `${poiLayerId}-parks`;
}
