const fakeAuckland = {
    code: "FAKE_NZL_AKL",
    location: { lat: -36.8484, lng: 174.7633 },
    country: "New Zealand",
    region: "Auckland",
    // eslint-disable-next-line max-len
    attributionHTML: 'Fake transit information derived from <a href="https://at.govt.nz/about-us/at-data-sources/">Auckland Transport</a> / <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>',
    defaultZoom: 12.5,
    defaultRouteIds: ["FAKE_NZL_AKL|25B", "FAKE_NZL_AKL|70"],
};

export const hiddenRegionsResponse = {
    message: "See regions attached",
    regions: [fakeAuckland],
    unknown: [],
    route: "regions",
    status: "success",
};

export const unknownRouteResponse = {
    message: "See routes attached",
    routes: [],
    unknown: ["NZL_AKL|NOPE"],
    route: "routes",
    status: "success",
};

export const ipLocationErrorResponse = {
    message: "Failed to get IP location.",
    route: "iplocation",
    status: "error",
};
