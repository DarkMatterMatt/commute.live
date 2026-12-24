import type { SearchRoute } from "./types";

interface RankRoutesOptions {
    isActive: (route: SearchRoute) => boolean;
    showSchoolBuses: boolean;
}

/**
 * Returns the routes that match the search query, best match first.
 */
export function rankRoutes(
    routes: SearchRoute[],
    rawQuery: string,
    { isActive, showSchoolBuses }: RankRoutesOptions,
): SearchRoute[] {
    const query = rawQuery.toLowerCase();

    const weighted = routes.map(r => {
        let filterWeight = 0;
        if (r.shortNameLower === query) {
            filterWeight += 50;
        }
        else if (r.shortNameLower.startsWith(query)) {
            filterWeight += 25;
        }
        if (r.longNameLower.includes(query)) {
            filterWeight += 5;
        }
        r.longNameWords.forEach(word => {
            if (word.startsWith(query)) {
                filterWeight += 5;
            }
            else if (word.includes(query)) {
                filterWeight += 1;
            }
        });

        return [filterWeight, r] as const;
    });

    const filtered = weighted.filter(([weight, r]) => {
        // Filter out routes with no weight or already active
        if (!weight || isActive(r)) {
            return false;
        }
        // Filter out school buses (type 712) if the setting is off
        if (!showSchoolBuses && r.type === 712) {
            return false;
        }
        return true;
    });
    filtered.sort(([a], [b]) => b - a);
    return filtered.map(([, r]) => r);
}
