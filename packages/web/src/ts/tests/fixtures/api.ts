import type { Id } from "@commutelive/common";

const isId = (value: string): value is Id => /^[A-Z]+_[A-Z]+\|\w+$/.test(value);

export function toId(value: string): Id {
    if (isId(value)) {
        return value;
    }
    throw new Error(`Invalid route ID: ${value}`);
}

const auckland = {
    code: "NZL_AKL",
    location: { lat: -36.8484, lng: 174.7633 },
    country: "New Zealand",
    region: "Auckland",
    // eslint-disable-next-line max-len
    attributionHTML: 'Transit information from <a href="https://at.govt.nz/about-us/at-data-sources/">Auckland Transport</a> / <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>',
    defaultZoom: 13,
    defaultRouteIds: ["NZL_AKL|25B", "NZL_AKL|70"],
};

export const regionsResponse = {
    message: "See regions attached",
    regions: [auckland],
    unknown: [],
    route: "regions",
    status: "success",
};

const vehicle = {
    status: "success",
    route: "live/vehicle",
    id: "NZL_AKL|70",
    directionId: 1,
    lastUpdated: 1797935515000,
    position: { lat: -36.9297154, lng: 174.91224 },
    bearing: 202,
    vehicleId: "24604",
    occupancyStatus: 1,
};

const route70 = {
    shortName: "70",
    vehicles: [vehicle],
};

export const routesResponse = {
    message: "See routes attached",
    routes: [route70],
    unknown: [],
    route: "routes",
    status: "success",
};

export const listErrorResponse = {
    errors: ["Unknown region: NZL_NOPE."],
    route: "list",
    status: "error",
};
