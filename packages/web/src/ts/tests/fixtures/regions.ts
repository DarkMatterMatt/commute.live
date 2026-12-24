import type { Id, ListRouteResult, PartialRegionDataResult, RegionDataResult } from "@commutelive/common";

const isId = (value: string): value is Id => /^[A-Z]+_[A-Z]+\|.+$/.test(value);

function toId(value: string): Id {
    if (isId(value)) {
        return value;
    }
    throw new Error(`Invalid route ID: ${value}`);
}

/* eslint-disable max-len */
export const auckland: RegionDataResult = {
    code: "NZL_AKL",
    location: { lat: -36.8484, lng: 174.7633 },
    country: "New Zealand",
    region: "Auckland",
    attributionHTML: 'Transit information from <a href="https://at.govt.nz/about-us/at-data-sources/">Auckland Transport</a> / <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>',
    defaultZoom: 13,
    defaultRouteIds: [toId("NZL_AKL|25B"), toId("NZL_AKL|70")],
};

export const sydney: PartialRegionDataResult<"code" | "country" | "region" | "attributionHTML"> = {
    code: "AUS_SYD",
    country: "Australia",
    region: "New South Wales",
    attributionHTML: 'Transit information from <a href="https://opendata.transport.nsw.gov.au/">Transport for NSW</a> / <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>',
};

export const aucklandRoutes: ListRouteResult[] = [
    { id: toId("NZL_AKL|106"), longNames: ["Freemans Bay Loop", null], shapeIds: ["1256-10601-0c36db14", null], shortName: "106", type: 3 },
    { id: toId("NZL_AKL|111"), longNames: ["Royal Heights Loop", null], shapeIds: ["1111-11103-aadc3f11", null], shortName: "111", type: 3 },
    { id: toId("NZL_AKL|116"), longNames: ["West Hills Loop", null], shapeIds: ["1135-11603-5c06514c", null], shortName: "116", type: 3 },
    { id: toId("NZL_AKL|186"), longNames: ["South Lynn Loop", null], shapeIds: ["1094-18605-227a611d", null], shortName: "186", type: 3 },
    { id: toId("NZL_AKL|888"), longNames: ["Albany Heights Loop", null], shapeIds: ["1257-88801-1d65b20b", null], shortName: "888", type: 3 },
    { id: toId("NZL_AKL|924"), longNames: ["Hillcrest to City (Mayoral Dr)", null], shapeIds: ["1305-92401-cea78a75", null], shortName: "924", type: 3 },
    { id: toId("NZL_AKL|999"), longNames: ["Warkworth Loop", null], shapeIds: ["1342-99901-1f76c0e1", null], shortName: "999", type: 3 },
    { id: toId("NZL_AKL|E-W"), longNames: ["E-W", "E-W"], shapeIds: ["258-880001-a7ac99b9", "258-880002-bf21076d"], shortName: "E-W", type: 2 },
    { id: toId("NZL_AKL|HCRU"), longNames: ["Harbour Cruise", null], shapeIds: ["524-94041-aadf4683", null], shortName: "HCRU", type: 4 },
    { id: toId("NZL_AKL|O-W"), longNames: ["O-W", "O-W"], shapeIds: ["259-860001-f60817d2", "259-860002-6b6c52a7"], shortName: "O-W", type: 2 },
    { id: toId("NZL_AKL|S-C"), longNames: ["S-C", "S-C"], shapeIds: ["257-870005-926893b6", "257-870006-370b2aed"], shortName: "S-C", type: 2 },
    { id: toId("NZL_AKL|041"), longNames: ["Mangere to Otahuhu Schools", null], shapeIds: ["867-04161-ce93f304", null], shortName: "041", type: 712 },
    { id: toId("NZL_AKL|519"), longNames: ["Ellerslie to Baradene", null], shapeIds: ["1213-51951-2e13bead", null], shortName: "519", type: 712 },
    { id: toId("NZL_AKL|391"), longNames: [null, "Pukekohe Northeast loop"], shapeIds: [null, "1051-39106-6a1f594c"], shortName: "391", type: 3 },
    { id: toId("NZL_AKL|393"), longNames: [null, "Pukekohe South Loop"], shapeIds: [null, "1053-39306-547a2238"], shortName: "393", type: 3 },
    { id: toId("NZL_AKL|503"), longNames: [null, "Matiatia Wharf to Oneroa"], shapeIds: [null, "1349-50302-b5d99b22"], shortName: "503", type: 3 },
    { id: toId("NZL_AKL|032"), longNames: [null, "Westlake Boys to Browns Bay"], shapeIds: [null, "361-03258-3e65b8bc"], shortName: "032", type: 712 },
    { id: toId("NZL_AKL|069"), longNames: [null, "St Johns School to Albany"], shapeIds: [null, "592-06954-23910feb"], shortName: "069", type: 712 },
    { id: toId("NZL_AKL|540"), longNames: [null, "Sacred Heart to Glen Innes"], shapeIds: [null, "1214-54052-4faa21cc"], shortName: "540", type: 712 },
    { id: toId("NZL_AKL|548"), longNames: [null, "St Ignatius to Glendowie"], shapeIds: [null, "1205-54852-9d0ec163"], shortName: "548", type: 712 },
    { id: toId("NZL_AKL|813"), longNames: [null, "Takapuna Grammar to Takapuna"], shapeIds: [null, "731-81352-4cca217e"], shortName: "813", type: 712 },
];
/* eslint-enable max-len */
