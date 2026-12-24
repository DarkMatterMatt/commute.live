/* eslint-disable max-len */
import type { Id } from "@commutelive/common";
import type { SearchRoute } from "../../types";

const isId = (value: string): value is Id => /^[A-Z]+_[A-Z]+\|\w+$/.test(value);

function toId(value: string): Id {
    if (isId(value)) {
        return value;
    }
    throw new Error(`Invalid route ID: ${value}`);
}

export const searchRoutes: SearchRoute[] = [
    { region: "NZL_AKL", id: toId("NZL_AKL|126"), type: 3, shortName: "126", shortNameLower: "126", longName: "Albany to Westgate via Riverhead", longNameLower: "albany to westgate via riverhead", longNameWords: ["albany", "westgate", "riverhead"] },
    { region: "NZL_AKL", id: toId("NZL_AKL|14"), type: 3, shortName: "14", shortNameLower: "14", longName: "Lincoln Rd to New Lynn via Henderson", longNameLower: "lincoln rd to new lynn via henderson", longNameWords: ["lincoln", "rd", "new", "lynn", "henderson"] },
    { region: "NZL_AKL", id: toId("NZL_AKL|143"), type: 3, shortName: "143", shortNameLower: "143", longName: "Henderson to Ranui via Sturges Road", longNameLower: "henderson to ranui via sturges road", longNameWords: ["henderson", "ranui", "sturges", "road"] },
    { region: "NZL_AKL", id: toId("NZL_AKL|324"), type: 3, shortName: "324", shortNameLower: "324", longName: "Landing Drive to Otahuhu Town Centre via Mangere Town Centre", longNameLower: "landing drive to otahuhu town centre via mangere town centre", longNameWords: ["landing", "drive", "otahuhu", "town", "centre", "mangere", "town", "centre"] },
    { region: "NZL_AKL", id: toId("NZL_AKL|805"), type: 3, shortName: "805", shortNameLower: "805", longName: "Belmont Shops to Devonport Wharf via Ngataringa Rd", longNameLower: "belmont shops to devonport wharf via ngataringa rd", longNameWords: ["belmont", "shops", "devonport", "wharf", "ngataringa", "rd"] },
    { region: "NZL_AKL", id: toId("NZL_AKL|MTAR"), type: 4, shortName: "MTAR", shortNameLower: "mtar", longName: "Downtown Pier 14 to Waiheke 3", longNameLower: "downtown pier 14 to waiheke 3", longNameWords: ["downtown", "pier", "waiheke"] },
    { region: "NZL_AKL", id: toId("NZL_AKL|081"), type: 712, shortName: "081", shortNameLower: "081", longName: "Belmont Intermediate to Stanley Bay", longNameLower: "belmont intermediate to stanley bay", longNameWords: ["belmont", "intermediate", "stanley", "bay"] },
];
