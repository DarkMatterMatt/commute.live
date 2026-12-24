import { type ListRoutesResult, Preconditions } from "@commutelive/common";
import { GetRouteGenerator } from "./get_route";

export const listRoute = new GetRouteGenerator<["region"], [], ListRoutesResult>({
    name: "list",
    requiredParams: ["region"],
    optionalParams: [],
    requiresRegion: true,
    executor: async (route, { region }) => {
        const routes = await Preconditions.checkExists(region, "Region is expected.").getRoutesSummary();
        return route.finish("success", {
            message: "See routes attached.",
            routes,
        });
    },
});
