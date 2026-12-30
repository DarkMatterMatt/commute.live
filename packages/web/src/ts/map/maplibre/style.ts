import type { StyleSpecification } from "maplibre-gl";

export type HexColor = `#${string}`;

// type aliases, not interfaces, so Object.entries keeps the value types
export type Palette = {
    land: HexColor;
    park: HexColor;
    parkOutline: HexColor;
    pitch: HexColor;
    hospital: HexColor;
    water: HexColor;
    aeroway: HexColor;
    runway: HexColor;
    road: HexColor;
    roadCasing: HexColor;
    highway: HexColor;
    highwayCasing: HexColor;
    path: HexColor;
    transit: HexColor;
    building: HexColor;
    buildingOutline: HexColor;
    boundary: HexColor;
    textHalo: HexColor;
    place: HexColor;
    locality: HexColor;
    poi: HexColor;
    parkLabel: HexColor;
    transitLabel: HexColor;
    roadLabel: HexColor;
    waterLabel: HexColor;
    waterHalo: HexColor;
};

export type GlobalState = Palette & { simple: boolean };

/**
 * @license
 * Based on https://tiles.openfreemap.org/styles/liberty, recoloured to match Google Maps' standard
 * and night maps, with a `simple` global state that hides some layers. The original's licence:
 *
 * ## Code License
 *
 * The Mapbox GL Style JSON file is originally derived from [OSM Bright from Mapbox Open
 * Styles](https://github.com/mapbox/mapbox-gl-styles/blob/master/LICENSE.md). The modified Mapbox
 * GL Style JSON retains the same BSD license.
 *
 * > Redistribution and use in source and binary forms, with or without modification,
 * are permitted provided that the following conditions are met:
 *
 * > * Redistributions of source code must retain the above copyright notice, this list of
 * conditions and the following disclaimer.
 * * Redistributions in binary form must reproduce the above copyright notice, this list of
 * conditions and the following disclaimer in the documentation and/or other materials provided
 * with the distribution.
 * * Neither the name of Mapbox nor the names of its contributors may be used to endorse or promote
 * products derived from this software without specific prior written permission.
 *
 * > THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR
 * IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND
 * FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR
 * CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
 * THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR
 * OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 *
 * ## Design License
 *
 * The look and feel of the OSM liberty map design is also derived (although heavily altered) from
 * [OSM Bright from Mapbox Open
 * Styles](https://github.com/mapbox/mapbox-gl-styles/blob/master/LICENSE.md) which is licensed
 * under the Creative Commons Attribution 3.0 license.
 *
 * The map is displaying and styling the data from [OpenMapTiles](https://openmaptiles.org/) with
 * [CC-BY 4.0 design license](https://github.com/openmaptiles/openmaptiles/blob/master/LICENSE.md).
 *
 * The products or services using this map style need to visibly credit "OpenMapTiles.org" or
 * reference "OpenMapTiles" with a link to http://openmaptiles.org/. For a browsable electronic map
 * based on OpenMapTiles and OpenStreetMap data, the credit should appear in the corner of the map.
 * For example:
 *
 * [© OpenMapTiles](https://openmaptiles.org/)
 * [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
 *
 * For printed and static maps a similar attribution should be made in a textual description near
 * the image, in the same fashion as if you cite a photograph.
 *
 * ## Icons
 *
 * OSM Liberty is using the [Maki POI icon
 * set](https://github.com/mapbox/maki/blob/master/LICENSE.txt) which is licensed under CC0 1.0
 * Universal.
 *
 * The right arrow was derived from [Wikipedia][wiki_arrow] which is in the public domain.
 *
 * [wiki_arrow]: https://commons.wikimedia.org/wiki/File:Arrowright.svg
 *
 * ## Fonts
 *
 * OSM Liberty is using the Roboto font family (Copyright 2011 Google).
 * Roboto is licensed under the [Apache License, Version
 * 2.0](https://github.com/google/roboto/blob/master/LICENSE).
 */
export function createStyle(state: GlobalState): StyleSpecification {
    return {
        version: 8,
        state: Object.fromEntries(Object.entries(state).map(([key, value]) => [key, { default: value }])),
        sources: { openmaptiles: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
        sprite: "https://tiles.openfreemap.org/sprites/ofm_f384/ofm",
        glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
        layers: [
            { id: "background", type: "background", paint: { "background-color": ["global-state", "land"] } },
            {
                "id": "park",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "park",
                "filter": ["match", ["geometry-type"], ["MultiPolygon", "Polygon"], true, false],
                "paint": {
                    "fill-color": ["global-state", "park"],
                    "fill-opacity": 1,
                    "fill-outline-color": ["global-state", "parkOutline"],
                },
            },
            {
                "id": "park_outline",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "park",
                "filter": ["match", ["geometry-type"], ["MultiPolygon", "Polygon"], true, false],
                "paint": { "line-color": ["global-state", "parkOutline"], "line-dasharray": [1, 1.5] },
            },
            {
                "id": "landcover_wood",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landcover",
                "filter": ["==", ["get", "class"], "wood"],
                "paint": { "fill-antialias": false, "fill-color": ["global-state", "park"] },
            },
            {
                "id": "landcover_grass",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landcover",
                "filter": ["==", ["get", "class"], "grass"],
                "paint": { "fill-antialias": false, "fill-color": ["global-state", "park"] },
            },
            {
                "id": "landcover_ice",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landcover",
                "filter": ["==", ["get", "class"], "ice"],
                "paint": { "fill-antialias": false, "fill-color": ["global-state", "land"], "fill-opacity": 0.8 },
            },
            {
                "id": "landcover_wetland",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landcover",
                "minzoom": 12,
                "filter": ["==", ["get", "class"], "wetland"],
                "paint": {
                    "fill-antialias": true,
                    "fill-opacity": 0.8,
                    "fill-translate-anchor": "map",
                    "fill-color": ["global-state", "park"],
                },
            },
            {
                "id": "landuse_pitch",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landuse",
                "filter": ["==", ["get", "class"], "pitch"],
                "paint": { "fill-color": ["global-state", "pitch"] },
            },
            {
                "id": "landuse_track",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landuse",
                "filter": ["==", ["get", "class"], "track"],
                "paint": { "fill-color": ["global-state", "pitch"] },
            },
            {
                "id": "landuse_cemetery",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landuse",
                "filter": ["==", ["get", "class"], "cemetery"],
                "paint": { "fill-color": ["global-state", "park"] },
            },
            {
                "id": "landuse_hospital",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landuse",
                "filter": ["==", ["get", "class"], "hospital"],
                "paint": { "fill-color": ["global-state", "hospital"] },
            },
            {
                "id": "waterway_tunnel",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "waterway",
                "filter": ["==", ["get", "brunnel"], "tunnel"],
                "paint": {
                    "line-color": ["global-state", "water"],
                    "line-dasharray": [3, 3],
                    "line-gap-width": ["interpolate", ["linear"], ["zoom"], 12, 0, 20, 6],
                    "line-opacity": 1,
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 8, 1, 20, 2],
                },
            },
            {
                "id": "waterway_river",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "waterway",
                "filter": ["all", ["==", ["get", "class"], "river"], ["!=", ["get", "brunnel"], "tunnel"]],
                "layout": { "line-cap": "round" },
                "paint": {
                    "line-color": ["global-state", "water"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 11, 0.5, 20, 6],
                },
            },
            {
                "id": "waterway_other",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "waterway",
                "filter": ["all", ["!=", ["get", "class"], "river"], ["!=", ["get", "brunnel"], "tunnel"]],
                "layout": { "line-cap": "round" },
                "paint": {
                    "line-color": ["global-state", "water"],
                    "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 13, 0.5, 20, 6],
                },
            },
            {
                "id": "water",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "water",
                "filter": ["!=", ["get", "brunnel"], "tunnel"],
                "paint": { "fill-color": ["global-state", "water"] },
            },
            {
                "id": "landcover_sand",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "landcover",
                "filter": ["==", ["get", "class"], "sand"],
                "paint": { "fill-color": ["global-state", "land"] },
            },
            {
                "id": "aeroway_fill",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "aeroway",
                "minzoom": 11,
                "filter": ["match", ["geometry-type"], ["MultiPolygon", "Polygon"], true, false],
                "paint": { "fill-color": ["global-state", "aeroway"], "fill-opacity": 0.7 },
            },
            {
                "id": "aeroway_runway",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "aeroway",
                "minzoom": 11,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                    ["==", ["get", "class"], "runway"],
                ],
                "paint": {
                    "line-color": ["global-state", "runway"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 11, 3, 20, 16],
                },
            },
            {
                "id": "aeroway_taxiway",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "aeroway",
                "minzoom": 11,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                    ["==", ["get", "class"], "taxiway"],
                ],
                "paint": {
                    "line-color": ["global-state", "runway"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 11, 0.5, 20, 6],
                },
            },
            {
                "id": "tunnel_motorway_link_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "class"], "motorway"],
                    ["==", ["get", "ramp"], 1],
                    ["==", ["get", "brunnel"], "tunnel"],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highwayCasing"],
                    "line-dasharray": [0.5, 0.25],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 1, 13, 3, 14, 4, 20, 15],
                },
            },
            {
                "id": "tunnel_service_track_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["service", "track"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-dasharray": [0.5, 0.25],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 15, 1, 16, 4, 20, 11],
                },
            },
            {
                "id": "tunnel_link_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "ramp"], 1], ["==", ["get", "brunnel"], "tunnel"]],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 1, 13, 3, 14, 4, 20, 15],
                },
            },
            {
                "id": "tunnel_street_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["street", "street_limited"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-opacity": ["interpolate", ["linear"], ["zoom"], 12, 0, 12.5, 1],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 0.5, 13, 1, 14, 4, 20, 15],
                },
            },
            {
                "id": "tunnel_secondary_tertiary_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["secondary", "tertiary"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 8, 1.5, 20, 17],
                },
            },
            {
                "id": "tunnel_trunk_primary_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["primary", "trunk"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0.4, 6, 0.7, 7, 1.75, 20, 22],
                },
            },
            {
                "id": "tunnel_motorway_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "class"], "motorway"],
                    ["!=", ["get", "ramp"], 1],
                    ["==", ["get", "brunnel"], "tunnel"],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highwayCasing"],
                    "line-dasharray": [0.5, 0.25],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0.4, 6, 0.7, 7, 1.75, 20, 22],
                },
            },
            {
                "id": "tunnel_path_pedestrian",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["path", "pedestrian"], true, false],
                ],
                "paint": {
                    "line-color": ["global-state", "path"],
                    "line-dasharray": [1, 0.75],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 14, 0.5, 20, 10],
                },
            },
            {
                "id": "tunnel_motorway_link",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "class"], "motorway"],
                    ["==", ["get", "ramp"], 1],
                    ["==", ["get", "brunnel"], "tunnel"],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highway"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12.5, 0, 13, 1.5, 14, 2.5, 20, 11.5],
                },
            },
            {
                "id": "tunnel_service_track",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["service", "track"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 15.5, 0, 16, 2, 20, 7.5],
                },
            },
            {
                "id": "tunnel_link",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "ramp"], 1], ["==", ["get", "brunnel"], "tunnel"]],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12.5, 0, 13, 1.5, 14, 2.5, 20, 11.5],
                },
            },
            {
                "id": "tunnel_minor",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["minor"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 13.5, 0, 14, 2.5, 20, 11.5],
                },
            },
            {
                "id": "tunnel_secondary_tertiary",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["secondary", "tertiary"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 6.5, 0, 7, 0.5, 20, 10],
                },
            },
            {
                "id": "tunnel_trunk_primary",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["primary", "trunk"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0, 7, 1, 20, 18],
                },
            },
            {
                "id": "tunnel_motorway",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "class"], "motorway"],
                    ["!=", ["get", "ramp"], 1],
                    ["==", ["get", "brunnel"], "tunnel"],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highway"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0, 7, 1, 20, 18],
                },
            },
            {
                "id": "tunnel_major_rail",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["rail"], true, false],
                ],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14, 0.4, 15, 0.75, 20, 2],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "tunnel_major_rail_hatching",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "brunnel"], "tunnel"], ["==", ["get", "class"], "rail"]],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-dasharray": [0.2, 8],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14.5, 0, 15, 3, 20, 8],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "tunnel_transit_rail",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "tunnel"],
                    ["match", ["get", "class"], ["transit"], true, false],
                ],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14, 0.4, 15, 0.75, 20, 2],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "tunnel_transit_rail_hatching",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "brunnel"], "tunnel"], ["==", ["get", "class"], "transit"]],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-dasharray": [0.2, 8],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14.5, 0, 15, 3, 20, 8],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "road_area_pattern",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["match", ["geometry-type"], ["MultiPolygon", "Polygon"], true, false],
                "paint": { "fill-color": ["global-state", "road"] },
            },
            {
                "id": "road_motorway_link_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 12,
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "class"], "motorway"],
                    ["==", ["get", "ramp"], 1],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highwayCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 1, 13, 3, 14, 4, 20, 15],
                },
            },
            {
                "id": "road_service_track_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["service", "track"], true, false],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 15, 1, 16, 4, 20, 11],
                },
            },
            {
                "id": "road_link_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 13,
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["motorway", "path", "pedestrian", "service", "track"], false, true],
                    ["==", ["get", "ramp"], 1],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 1, 13, 3, 14, 4, 20, 15],
                },
            },
            {
                "id": "road_minor_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["minor"], true, false],
                    ["!=", ["get", "ramp"], 1],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-opacity": ["interpolate", ["linear"], ["zoom"], 12, 0, 12.5, 1],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 0.5, 13, 1, 14, 4, 20, 20],
                },
            },
            {
                "id": "road_secondary_tertiary_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["secondary", "tertiary"], true, false],
                    ["!=", ["get", "ramp"], 1],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 8, 1.5, 20, 17],
                },
            },
            {
                "id": "road_trunk_primary_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["primary", "trunk"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0.4, 6, 0.7, 7, 1.75, 20, 22],
                },
            },
            {
                "id": "road_motorway_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 5,
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "class"], "motorway"],
                    ["!=", ["get", "ramp"], 1],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highwayCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0.4, 6, 0.7, 7, 1.75, 20, 22],
                },
            },
            {
                "id": "road_path_pedestrian",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 14,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["path", "pedestrian"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "path"],
                    "line-dasharray": [1, 0.7],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 14, 1, 20, 10],
                },
            },
            {
                "id": "road_motorway_link",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 12,
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "class"], "motorway"],
                    ["==", ["get", "ramp"], 1],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highway"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12.5, 0, 13, 1.5, 14, 2.5, 20, 11.5],
                },
            },
            {
                "id": "road_service_track",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["service", "track"], true, false],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 15.5, 0, 16, 2, 20, 7.5],
                },
            },
            {
                "id": "road_link",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 13,
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "ramp"], 1],
                    ["match", ["get", "class"], ["motorway", "path", "pedestrian", "service", "track"], false, true],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12.5, 0, 13, 1.5, 14, 2.5, 20, 11.5],
                },
            },
            {
                "id": "road_minor",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["minor"], true, false],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 13.5, 0, 14, 2.5, 20, 18],
                },
            },
            {
                "id": "road_secondary_tertiary",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["secondary", "tertiary"], true, false],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 6.5, 0, 8, 0.5, 20, 13],
                },
            },
            {
                "id": "road_trunk_primary",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["match", ["get", "class"], ["primary", "trunk"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0, 7, 1, 20, 18],
                },
            },
            {
                "id": "road_motorway",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 5,
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "class"], "motorway"],
                    ["!=", ["get", "ramp"], 1],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highway"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0, 7, 1, 20, 18],
                },
            },
            {
                "id": "road_major_rail",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "class"], "rail"],
                ],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14, 0.4, 15, 0.75, 20, 2],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "road_major_rail_hatching",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "class"], "rail"],
                ],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-dasharray": [0.2, 8],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14.5, 0, 15, 3, 20, 8],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "road_transit_rail",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "class"], "transit"],
                ],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14, 0.4, 15, 0.75, 20, 2],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "road_transit_rail_hatching",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["get", "brunnel"], ["bridge", "tunnel"], false, true],
                    ["==", ["get", "class"], "transit"],
                ],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-dasharray": [0.2, 8],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14.5, 0, 15, 3, 20, 8],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "road_one_way_arrow",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 16,
                "filter": ["==", ["get", "oneway"], 1],
                "layout": { "icon-image": "arrow", "symbol-placement": "line" },
                "paint": {},
            },
            {
                "id": "road_one_way_arrow_opposite",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "minzoom": 16,
                "filter": ["==", ["get", "oneway"], -1],
                "layout": { "icon-image": "arrow", "icon-rotate": 180, "symbol-placement": "line" },
                "paint": {},
            },
            {
                "id": "bridge_motorway_link_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "class"], "motorway"],
                    ["==", ["get", "ramp"], 1],
                    ["==", ["get", "brunnel"], "bridge"],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highwayCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 1, 13, 3, 14, 4, 20, 15],
                },
            },
            {
                "id": "bridge_service_track_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["service", "track"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 15, 1, 16, 4, 20, 11],
                },
            },
            {
                "id": "bridge_link_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "class"], "link"], ["==", ["get", "brunnel"], "bridge"]],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 1, 13, 3, 14, 4, 20, 15],
                },
            },
            {
                "id": "bridge_street_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["street", "street_limited"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-opacity": ["interpolate", ["linear"], ["zoom"], 12, 0, 12.5, 1],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12, 0.5, 13, 1, 14, 4, 20, 25],
                },
            },
            {
                "id": "bridge_path_pedestrian_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["path", "pedestrian"], true, false],
                ],
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-dasharray": [1, 0],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 14, 1.5, 20, 18],
                },
            },
            {
                "id": "bridge_secondary_tertiary_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["secondary", "tertiary"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 8, 1.5, 20, 17],
                },
            },
            {
                "id": "bridge_trunk_primary_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["primary", "trunk"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "roadCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0.4, 6, 0.7, 7, 1.75, 20, 22],
                },
            },
            {
                "id": "bridge_motorway_casing",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "class"], "motorway"],
                    ["!=", ["get", "ramp"], 1],
                    ["==", ["get", "brunnel"], "bridge"],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highwayCasing"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0.4, 6, 0.7, 7, 1.75, 20, 22],
                },
            },
            {
                "id": "bridge_path_pedestrian",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["path", "pedestrian"], true, false],
                ],
                "paint": {
                    "line-color": ["global-state", "path"],
                    "line-dasharray": [1, 0.3],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 14, 0.5, 20, 10],
                },
            },
            {
                "id": "bridge_motorway_link",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "class"], "motorway"],
                    ["==", ["get", "ramp"], 1],
                    ["==", ["get", "brunnel"], "bridge"],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highway"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12.5, 0, 13, 1.5, 14, 2.5, 20, 11.5],
                },
            },
            {
                "id": "bridge_service_track",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["service", "track"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 15.5, 0, 16, 2, 20, 7.5],
                },
            },
            {
                "id": "bridge_link",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "class"], "link"], ["==", ["get", "brunnel"], "bridge"]],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 12.5, 0, 13, 1.5, 14, 2.5, 20, 11.5],
                },
            },
            {
                "id": "bridge_street",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["minor"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 13.5, 0, 14, 2.5, 20, 18],
                },
            },
            {
                "id": "bridge_secondary_tertiary",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["secondary", "tertiary"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 6.5, 0, 7, 0.5, 20, 10],
                },
            },
            {
                "id": "bridge_trunk_primary",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "brunnel"], "bridge"],
                    ["match", ["get", "class"], ["primary", "trunk"], true, false],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "road"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0, 7, 1, 20, 18],
                },
            },
            {
                "id": "bridge_motorway",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": [
                    "all",
                    ["==", ["get", "class"], "motorway"],
                    ["!=", ["get", "ramp"], 1],
                    ["==", ["get", "brunnel"], "bridge"],
                ],
                "layout": { "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "highway"],
                    "line-width": ["interpolate", ["exponential", 1.2], ["zoom"], 5, 0, 7, 1, 20, 18],
                },
            },
            {
                "id": "bridge_major_rail",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "class"], "rail"], ["==", ["get", "brunnel"], "bridge"]],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14, 0.4, 15, 0.75, 20, 2],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "bridge_major_rail_hatching",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "class"], "rail"], ["==", ["get", "brunnel"], "bridge"]],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-dasharray": [0.2, 8],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14.5, 0, 15, 3, 20, 8],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "bridge_transit_rail",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "class"], "transit"], ["==", ["get", "brunnel"], "bridge"]],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14, 0.4, 15, 0.75, 20, 2],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "bridge_transit_rail_hatching",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "transportation",
                "filter": ["all", ["==", ["get", "class"], "transit"], ["==", ["get", "brunnel"], "bridge"]],
                "paint": {
                    "line-color": ["global-state", "transit"],
                    "line-dasharray": [0.2, 8],
                    "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 14.5, 0, 15, 3, 20, 8],
                },
                "layout": { visibility: ["case", ["global-state", "simple"], "none", "visible"] },
            },
            {
                "id": "building",
                "type": "fill",
                "source": "openmaptiles",
                "source-layer": "building",
                "minzoom": 13,
                "maxzoom": 14,
                "paint": {
                    "fill-color": ["global-state", "building"],
                    "fill-outline-color": ["global-state", "buildingOutline"],
                },
            },
            {
                "id": "boundary_3",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "boundary",
                "minzoom": 5,
                "filter": [
                    "all",
                    ["==", ["typeof", ["get", "admin_level"]], "number"],
                    [">=", ["get", "admin_level"], 3],
                    ["<=", ["get", "admin_level"], 6],
                    ["!=", ["get", "maritime"], 1],
                    ["!=", ["get", "disputed"], 1],
                    ["!", ["has", "claimed_by"]],
                ],
                "paint": {
                    "line-color": ["global-state", "boundary"],
                    "line-dasharray": [1, 1],
                    "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1, 11, 2],
                },
            },
            {
                "id": "boundary_2",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "boundary",
                "filter": [
                    "all",
                    ["==", ["get", "admin_level"], 2],
                    ["!=", ["get", "maritime"], 1],
                    ["!=", ["get", "disputed"], 1],
                    ["!", ["has", "claimed_by"]],
                ],
                "layout": { "line-cap": "round", "line-join": "round" },
                "paint": {
                    "line-color": ["global-state", "boundary"],
                    "line-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.4, 4, 1],
                    "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1, 5, 1.2, 12, 3],
                },
            },
            {
                "id": "boundary_disputed",
                "type": "line",
                "source": "openmaptiles",
                "source-layer": "boundary",
                "filter": ["all", ["!=", ["get", "maritime"], 1], ["==", ["get", "disputed"], 1]],
                "paint": {
                    "line-color": ["global-state", "boundary"],
                    "line-dasharray": [1, 2],
                    "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1, 5, 1.2, 12, 3],
                },
            },
            {
                "id": "waterway_line_label",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "waterway",
                "minzoom": 10,
                "filter": ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                "layout": {
                    "symbol-placement": "line",
                    "symbol-spacing": 350,
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], " ", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-letter-spacing": 0.2,
                    "text-max-width": 5,
                    "text-size": 14,
                },
                "paint": {
                    "text-color": ["global-state", "waterLabel"],
                    "text-halo-color": ["global-state", "waterHalo"],
                    "text-halo-width": 1.5,
                },
            },
            {
                "id": "water_name_point_label",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "water_name",
                "filter": ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false],
                "layout": {
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-letter-spacing": 0.2,
                    "text-max-width": 5,
                    "text-size": ["interpolate", ["linear"], ["zoom"], 0, 10, 8, 14],
                },
                "paint": {
                    "text-color": ["global-state", "waterLabel"],
                    "text-halo-color": ["global-state", "waterHalo"],
                    "text-halo-width": 1.5,
                },
            },
            {
                "id": "water_name_line_label",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "water_name",
                "filter": ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
                "layout": {
                    "symbol-placement": "line",
                    "symbol-spacing": 350,
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], " ", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-letter-spacing": 0.2,
                    "text-max-width": 5,
                    "text-size": 14,
                },
                "paint": {
                    "text-color": ["global-state", "waterLabel"],
                    "text-halo-color": ["global-state", "waterHalo"],
                    "text-halo-width": 1.5,
                },
            },
            {
                "id": "poi_r20",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "poi",
                "minzoom": 17,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false],
                    [">=", ["get", "rank"], 20],
                    ["!", ["global-state", "simple"]],
                    [
                        "match",
                        ["get", "class"],
                        [
                            "cemetery",
                            "college",
                            "school",
                            "hospital",
                            "town_hall",
                            "library",
                            "place_of_worship",
                            "police",
                            "fire_station",
                            "stadium",
                            "sports_centre",
                            "swimming",
                            "golf",
                        ],
                        true,
                        false,
                    ],
                ],
                "layout": {
                    "icon-image": [
                        "match",
                        ["get", "subclass"],
                        ["florist", "furniture"],
                        ["get", "subclass"],
                        ["get", "class"],
                    ],
                    "text-anchor": "top",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-max-width": 9,
                    "text-offset": [0, 0.6],
                    "text-size": 12,
                },
                "paint": {
                    "text-color": ["global-state", "poi"],
                    "text-halo-blur": 0.5,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "poi_park_r20",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "poi",
                "minzoom": 17,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false],
                    [">=", ["get", "rank"], 20],
                    ["==", ["get", "class"], "park"],
                ],
                "layout": {
                    "icon-image": [
                        "match",
                        ["get", "subclass"],
                        ["florist", "furniture"],
                        ["get", "subclass"],
                        ["get", "class"],
                    ],
                    "text-anchor": "top",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-max-width": 9,
                    "text-offset": [0, 0.6],
                    "text-size": 12,
                },
                "paint": {
                    "text-color": ["global-state", "parkLabel"],
                    "text-halo-blur": 0.5,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "poi_r7",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "poi",
                "minzoom": 16,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false],
                    [">=", ["get", "rank"], 7],
                    ["<", ["get", "rank"], 20],
                    ["!", ["global-state", "simple"]],
                    [
                        "match",
                        ["get", "class"],
                        [
                            "cemetery",
                            "college",
                            "school",
                            "hospital",
                            "town_hall",
                            "library",
                            "place_of_worship",
                            "police",
                            "fire_station",
                            "stadium",
                            "sports_centre",
                            "swimming",
                            "golf",
                        ],
                        true,
                        false,
                    ],
                ],
                "layout": {
                    "icon-image": [
                        "match",
                        ["get", "subclass"],
                        ["florist", "furniture"],
                        ["get", "subclass"],
                        ["get", "class"],
                    ],
                    "text-anchor": "top",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-max-width": 9,
                    "text-offset": [0, 0.6],
                    "text-size": 12,
                },
                "paint": {
                    "text-color": ["global-state", "poi"],
                    "text-halo-blur": 0.5,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "poi_park_r7",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "poi",
                "minzoom": 16,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false],
                    [">=", ["get", "rank"], 7],
                    ["<", ["get", "rank"], 20],
                    ["==", ["get", "class"], "park"],
                ],
                "layout": {
                    "icon-image": [
                        "match",
                        ["get", "subclass"],
                        ["florist", "furniture"],
                        ["get", "subclass"],
                        ["get", "class"],
                    ],
                    "text-anchor": "top",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-max-width": 9,
                    "text-offset": [0, 0.6],
                    "text-size": 12,
                },
                "paint": {
                    "text-color": ["global-state", "parkLabel"],
                    "text-halo-blur": 0.5,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "poi_r1",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "poi",
                "minzoom": 15,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false],
                    [">=", ["get", "rank"], 1],
                    ["<", ["get", "rank"], 7],
                    ["!", ["global-state", "simple"]],
                    [
                        "match",
                        ["get", "class"],
                        [
                            "cemetery",
                            "college",
                            "school",
                            "hospital",
                            "town_hall",
                            "library",
                            "place_of_worship",
                            "police",
                            "fire_station",
                            "stadium",
                            "sports_centre",
                            "swimming",
                            "golf",
                        ],
                        true,
                        false,
                    ],
                ],
                "layout": {
                    "icon-image": [
                        "match",
                        ["get", "subclass"],
                        ["florist", "furniture"],
                        ["get", "subclass"],
                        ["get", "class"],
                    ],
                    "text-anchor": "top",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-max-width": 9,
                    "text-offset": [0, 0.6],
                    "text-size": 12,
                },
                "paint": {
                    "text-color": ["global-state", "poi"],
                    "text-halo-blur": 0.5,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "poi_park_r1",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "poi",
                "minzoom": 15,
                "filter": [
                    "all",
                    ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false],
                    [">=", ["get", "rank"], 1],
                    ["<", ["get", "rank"], 7],
                    ["==", ["get", "class"], "park"],
                ],
                "layout": {
                    "icon-image": [
                        "match",
                        ["get", "subclass"],
                        ["florist", "furniture"],
                        ["get", "subclass"],
                        ["get", "class"],
                    ],
                    "text-anchor": "top",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-max-width": 9,
                    "text-offset": [0, 0.6],
                    "text-size": 12,
                },
                "paint": {
                    "text-color": ["global-state", "parkLabel"],
                    "text-halo-blur": 0.5,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "poi_transit",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "poi",
                "filter": ["match", ["get", "class"], ["airport", "bus", "rail"], true, false],
                "layout": {
                    "icon-image": ["to-string", ["get", "class"]],
                    "icon-size": 0.7,
                    "text-anchor": "left",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-max-width": 9,
                    "text-offset": [0.9, 0],
                    "text-size": 12,
                },
                "paint": {
                    "text-color": ["global-state", "transitLabel"],
                    "text-halo-blur": 0.5,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "highway-name-major",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "transportation_name",
                "minzoom": 12.2,
                "filter": ["match", ["get", "class"], ["primary", "secondary", "tertiary", "trunk"], true, false],
                "layout": {
                    "symbol-placement": "line",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], " ", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Regular"],
                    "text-rotation-alignment": "map",
                    "text-size": ["interpolate", ["linear"], ["zoom"], 13, 12, 14, 13],
                },
                "paint": {
                    "text-color": ["global-state", "roadLabel"],
                    "text-halo-blur": 0.5,
                    "text-halo-width": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                },
            },
            {
                "id": "airport",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "aerodrome_label",
                "minzoom": 10,
                "filter": ["all", ["has", "iata"]],
                "layout": {
                    "icon-image": "airport_11",
                    "icon-size": 1,
                    "text-anchor": "top",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Regular"],
                    "text-max-width": 9,
                    "text-offset": [0, 0.6],
                    "text-optional": true,
                    "text-padding": 2,
                    "text-size": 12,
                },
                "paint": {
                    "text-color": ["global-state", "poi"],
                    "text-halo-blur": 0.5,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_other",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "minzoom": 8,
                "filter": [
                    "match",
                    ["get", "class"],
                    ["city", "continent", "country", "state", "town", "village"],
                    false,
                    true,
                ],
                "layout": {
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-letter-spacing": 0.1,
                    "text-max-width": 9,
                    "text-size": ["interpolate", ["linear"], ["zoom"], 8, 9, 12, 10],
                    "text-transform": "uppercase",
                    "visibility": ["case", ["global-state", "simple"], "none", "visible"],
                },
                "paint": {
                    "text-color": ["global-state", "place"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_village",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "minzoom": 9,
                "filter": ["==", ["get", "class"], "village"],
                "layout": {
                    "icon-allow-overlap": true,
                    "icon-image": ["step", ["zoom"], "circle_11_black", 10, ""],
                    "icon-optional": false,
                    "icon-size": 0.2,
                    "text-anchor": "bottom",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Regular"],
                    "text-max-width": 8,
                    "text-size": ["interpolate", ["exponential", 1.2], ["zoom"], 7, 10, 11, 12],
                },
                "paint": {
                    "text-color": ["global-state", "locality"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_town",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "minzoom": 6,
                "filter": ["==", ["get", "class"], "town"],
                "layout": {
                    "icon-allow-overlap": true,
                    "icon-image": ["step", ["zoom"], "circle_11_black", 10, ""],
                    "icon-optional": false,
                    "icon-size": 0.2,
                    "text-anchor": "bottom",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Regular"],
                    "text-max-width": 8,
                    "text-size": ["interpolate", ["exponential", 1.2], ["zoom"], 7, 12, 11, 14],
                },
                "paint": {
                    "text-color": ["global-state", "locality"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_state",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "minzoom": 5,
                "maxzoom": 8,
                "filter": ["==", ["get", "class"], "state"],
                "layout": {
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Italic"],
                    "text-letter-spacing": 0.2,
                    "text-max-width": 9,
                    "text-size": ["interpolate", ["linear"], ["zoom"], 5, 10, 8, 14],
                    "text-transform": "uppercase",
                },
                "paint": {
                    "text-color": ["global-state", "place"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_city",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "minzoom": 3,
                "filter": ["all", ["==", ["get", "class"], "city"], ["!=", ["get", "capital"], 2]],
                "layout": {
                    "icon-allow-overlap": true,
                    "icon-image": ["step", ["zoom"], "circle_11_black", 9, ""],
                    "icon-optional": false,
                    "icon-size": 0.4,
                    "text-anchor": "bottom",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Regular"],
                    "text-max-width": 8,
                    "text-offset": [0, -0.1],
                    "text-size": ["interpolate", ["exponential", 1.2], ["zoom"], 4, 11, 7, 13, 11, 18],
                },
                "paint": {
                    "text-color": ["global-state", "locality"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_city_capital",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "minzoom": 3,
                "filter": ["all", ["==", ["get", "class"], "city"], ["==", ["get", "capital"], 2]],
                "layout": {
                    "icon-allow-overlap": true,
                    "icon-image": ["step", ["zoom"], "circle_11_black", 9, ""],
                    "icon-optional": false,
                    "icon-size": 0.5,
                    "text-anchor": "bottom",
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Bold"],
                    "text-max-width": 8,
                    "text-offset": [0, -0.2],
                    "text-size": ["interpolate", ["exponential", 1.2], ["zoom"], 4, 12, 7, 14, 11, 20],
                },
                "paint": {
                    "text-color": ["global-state", "locality"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_country_3",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "minzoom": 2,
                "maxzoom": 9,
                "filter": ["all", ["==", ["get", "class"], "country"], [">=", ["get", "rank"], 3]],
                "layout": {
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Bold"],
                    "text-max-width": 6.25,
                    "text-size": ["interpolate", ["linear"], ["zoom"], 3, 9, 7, 17],
                },
                "paint": {
                    "text-color": ["global-state", "place"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_country_2",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "maxzoom": 9,
                "filter": ["all", ["==", ["get", "class"], "country"], ["==", ["get", "rank"], 2]],
                "layout": {
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Bold"],
                    "text-max-width": 6.25,
                    "text-size": ["interpolate", ["linear"], ["zoom"], 2, 9, 5, 17],
                },
                "paint": {
                    "text-color": ["global-state", "place"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
            {
                "id": "label_country_1",
                "type": "symbol",
                "source": "openmaptiles",
                "source-layer": "place",
                "maxzoom": 9,
                "filter": ["all", ["==", ["get", "class"], "country"], ["==", ["get", "rank"], 1]],
                "layout": {
                    "text-field": [
                        "case",
                        ["has", "name:nonlatin"],
                        ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
                        ["coalesce", ["get", "name_en"], ["get", "name"]],
                    ],
                    "text-font": ["Noto Sans Bold"],
                    "text-max-width": 6.25,
                    "text-size": ["interpolate", ["linear"], ["zoom"], 1, 9, 4, 17],
                },
                "paint": {
                    "text-color": ["global-state", "place"],
                    "text-halo-blur": 1,
                    "text-halo-color": ["global-state", "textHalo"],
                    "text-halo-width": 1,
                },
            },
        ],
    };
}
