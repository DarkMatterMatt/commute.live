/* eslint-disable max-len */
import type { Id, ListRouteResult } from "@commutelive/common";

const isId = (value: string): value is Id => /^[A-Z]+_[A-Z]+\|\w+$/.test(value);

function toId(value: string): Id {
    if (isId(value)) {
        return value;
    }
    throw new Error(`Invalid route ID: ${value}`);
}

export const route101: ListRouteResult = { id: toId("NZL_AKL|101"), longNames: ["Pt Chevalier to Auckland University via Jervois Rd", "Auckland University to Pt Chevalier via Jervois Rd"], shapeIds: ["1254-10101-e00e9a19", "1254-10102-035fc72b"], shortName: "101", type: 3 };
export const route12: ListRouteResult = { id: toId("NZL_AKL|12"), longNames: ["Henderson to Constellation Station", "Constellation Station to Henderson"], shapeIds: ["1117-01201-bd73f769", "1117-01202-dfd184a7"], shortName: "12", type: 3 };
export const route11T: ListRouteResult = { id: toId("NZL_AKL|11T"), longNames: ["Northwest to City Centre via Triangle Rd", "City Centre to Northwest via Triangle Rd"], shapeIds: ["1203-01105-4f54d228", "1203-01106-dcf768fc"], shortName: "11T", type: 3 };
export const route11W: ListRouteResult = { id: toId("NZL_AKL|11W"), longNames: ["Northwest to City Centre via Waimumu Rd", "City Centre to Northwest via Waimumu Rd"], shapeIds: ["1222-01107-8dacdae9", "1222-01108-2a04785c"], shortName: "11W", type: 3 };
export const routeNX1: ListRouteResult = { id: toId("NZL_AKL|NX1"), longNames: ["Albany Station to Britomart (Lower Albert St)", "Britomart (Lower Albert St) to Albany Station"], shapeIds: ["1395-27001-d2ff132c", "1395-27002-547874c5"], shortName: "NX1", type: 3 };
export const routeAIR: ListRouteResult = { id: toId("NZL_AKL|AIR"), longNames: ["Airport Link via Puhinui Station", null], shapeIds: ["1397-38019-72a396be", null], shortName: "AIR", type: 3 };
export const route311: ListRouteResult = { id: toId("NZL_AKL|311"), longNames: [null, "Otahuhu Station to Otahuhu Station via Mangere Bridge"], shapeIds: [null, "1172-31102-08c97125"], shortName: "311", type: 3 };
export const route70H: ListRouteResult = { id: toId("NZL_AKL|70H"), longNames: [null, "Britomart to Howick And Botany via Ellerslie And Panmure"], shapeIds: [null, "1185-07010-9e60a2a0"], shortName: "70H", type: 3 };
