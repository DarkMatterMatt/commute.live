import type { StatusDataResult } from "@commutelive/common";
import { getStatus as getDataSourcesStatus } from "~/datasources/index";
import { GetRouteGenerator } from "./get_route";

export const statusRoute = new GetRouteGenerator<[], [], StatusDataResult>({
    name: "status",
    requiredParams: [],
    optionalParams: [],
    cacheMaxAge: 0,
    executor: async (route, { activeWebSockets, commit, regions }) => route.finish("success", {
        activeWebSockets: activeWebSockets.size,
        version: process.env.npm_package_version,
        commit,
        regions: await getDataSourcesStatus(regions),
    }),
});
