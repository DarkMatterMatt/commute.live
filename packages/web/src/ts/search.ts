import { createPromise, type RegionCode } from "@commutelive/common";
import type Api from "./api";
import { rankRoutes } from "./rank_routes";
import { render } from "./render";
import Route from "./route";
import { settings } from "./settings";
import type State from "./state";
import type { SearchRoute } from "./types";

class Search {
    private state: State;

    private readonly api: Api;

    private $search: HTMLInputElement;

    private $dropdown: HTMLElement;

    private currentRegion: "SMART" | RegionCode | null = null;

    private loadedRegion: RegionCode | null = null;

    private routesCache: null | Promise<SearchRoute[]> = null;

    public constructor(state: State, api: Api, $search: HTMLInputElement, $dropdown: HTMLElement) {
        this.state = state;
        this.api = api;
        this.$search = $search;
        this.$dropdown = $dropdown;

        $search.addEventListener("focus", () => {
            // enable lazy loading of routes
            this.load();
        });

        $search.addEventListener("input", () => {
            this.search();
        });

        $search.addEventListener("keyup", ev => {
            if (ev.key === "Escape") {
                this.clear();
            }
            if (ev.key === "Enter") {
                const $topResult = $dropdown.firstChild as HTMLElement;
                if ($topResult !== null) {
                    $topResult.click();
                    this.clear();
                }
            }
        });
    }

    public setRegion(region: "SMART" | RegionCode): void {
        if (this.currentRegion === region) {
            return;
        }
        this.currentRegion = region;
        this.routesCache = null;
    }

    private async load(): Promise<SearchRoute[]> {
        let regionCode: RegionCode;
        if (this.currentRegion == null) {
            throw new Error("Region must be set before loading routes");
        }

        if (this.currentRegion === "SMART") {
            const mapCenter = this.state.getMapCenter();
            const region = await this.state.getClosestRegion(mapCenter);
            this.$search.placeholder = `Searching routes in ${region.region}`;
            regionCode = region.code;
        }
        else if (this.currentRegion === this.loadedRegion && this.routesCache != null) {
            return this.routesCache;
        }
        else {
            regionCode = this.currentRegion;
        }

        // immediately set the cache to a promise so that if this function is called
        // again while the routes are loading, it will return the same promise
        const [promise, resolve] = createPromise<SearchRoute[]>();
        this.routesCache = promise;
        this.loadedRegion = regionCode;

        const region = await this.api.queryRegion(regionCode);
        this.$search.placeholder = `Searching routes in ${region.region}`;

        const REGEX_WORD = /[a-z]+/g;
        const routes = (await this.api.listRoutes(regionCode)).map(r => {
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

        resolve(routes);
        return promise;
    }

    private render(routes: SearchRoute[]): void {
        render.renderFilterDropdown(this.$dropdown, routes, routeData => {
            this.clear();
            this.state.activateRoute(routeData);
        });
    }

    private clear(): void {
        this.render([]);
        this.$search.value = "";
        this.$search.blur();
    }

    private async search(): Promise<void> {
        const rawQuery = this.$search.value;
        if (rawQuery === "") {
            this.render([]);
            return;
        }

        const routes = await this.load();
        if (rawQuery !== this.$search.value) {
            // the query has changed since we started loading the routes
            return;
        }

        this.render(rankRoutes(routes, rawQuery, {
            isActive: r => this.state.isActive(r),
            showSchoolBuses: settings.getVal("showSchoolBuses"),
        }));
    }
}

export default Search;
