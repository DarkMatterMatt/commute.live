import type { ListRouteResult, RegionCode } from "@commutelive/common";
import Route from "./route";
import type { SearchRoute } from "./types";

/**
 * Converts the routes from the API to search routes, sorted by route number.
 */
export function buildSearchIndex(regionCode: RegionCode, listRoutes: readonly ListRouteResult[]): SearchRoute[] {
    const REGEX_WORD = /[a-z]+/g;
    const routes = listRoutes.map(r => {
        const longName = Route.getLongName(r.longNames);
        const shortNameLower = r.shortName.toLowerCase();
        const longNameLower = longName.toLowerCase();
        const longNameWords = [];

        let m;
        do {
            m = REGEX_WORD.exec(longNameLower);
            if (m && !["to", "via"].includes(m[0])) {
                longNameWords.push(m[0]);
            }
        } while (m);

        return {
            region: regionCode,
            id: r.id,
            type: r.type,
            shortName: r.shortName,
            shortNameLower,
            longName,
            longNameLower,
            longNameWords,
        };
    });

    routes.sort((a, b) => {
        // sort by route number ascending, then alphabetically
        const aInt = Number.parseInt(a.shortName, 10);
        const bInt = Number.parseInt(b.shortName, 10);
        if (aInt !== bInt) {
            return aInt - bInt;
        }
        return a.shortName.localeCompare(b.shortName);
    });

    return routes;
}
