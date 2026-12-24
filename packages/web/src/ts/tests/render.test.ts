// Auckland and its routes were captured on 2026-12-22 from https://api.commute.live/v3/
// (regions?fields=&regions= and list?region=NZL_AKL). Production only serves Auckland,
// so Sydney's details come from packages/backend/src/datasources/aus_syd/index.ts.
import type { ListRouteResult } from "@commutelive/common";
import { beforeEach, describe, expect, it } from "vitest";
import Render from "../render";
import type { SearchRoute } from "../types";
import { auckland, aucklandRoutes, sydney } from "./fixtures/regions";

function toSearchRoute({ id, longNames, shortName, type }: ListRouteResult): SearchRoute {
    const longName = longNames[0] ?? longNames[1] ?? "";
    return {
        region: auckland.code,
        id,
        type,
        shortName,
        shortNameLower: shortName.toLowerCase(),
        longName,
        longNameLower: longName.toLowerCase(),
        longNameWords: [],
    };
}

describe("Render active routes", () => {
    let render: Render;
    let $regions: HTMLElement;
    let $attributions: HTMLElement;

    beforeEach(() => {
        render = new Render();
        $regions = document.createElement("div");
        $attributions = document.createElement("ul");
        render.setActiveRegionsElem($regions);
        render.setActiveRegionAttributionsElem($attributions);
    });

    it("adds the region header and attribution with the region's first route", () => {
        const $route1 = document.createElement("div");
        const $route2 = document.createElement("div");

        render.addActiveRoute($route1, auckland);
        render.addActiveRoute($route2, auckland);

        const $headers = $regions.querySelectorAll(".region");
        expect($headers).toHaveLength(1);
        expect($headers[0].querySelector(".region-title")?.textContent).toBe("New Zealand - Auckland");
        expect([...$headers[0].children].slice(1)).toEqual([$route1, $route2]);
        expect($attributions.children).toHaveLength(1);
        expect($attributions.textContent).toBe("Transit information from Auckland Transport / CC BY");
    });

    it("shows region headers only when there is more than one region", () => {
        const $aucklandRoute1 = document.createElement("div");
        const $aucklandRoute2 = document.createElement("div");
        const $sydneyRoute = document.createElement("div");

        render.addActiveRoute($aucklandRoute1, auckland);
        render.addActiveRoute($aucklandRoute2, auckland);
        expect($regions.classList.contains("show-active-region-headers")).toBe(false);

        render.addActiveRoute($sydneyRoute, sydney);
        expect($regions.classList.contains("show-active-region-headers")).toBe(true);
        expect($attributions.children).toHaveLength(2);

        render.removeActiveRoute($sydneyRoute, sydney);
        expect($regions.classList.contains("show-active-region-headers")).toBe(false);
        expect($regions.querySelector(".region-title")?.textContent).toBe("New Zealand - Auckland");
        expect($attributions.textContent).toBe("Transit information from Auckland Transport / CC BY");
    });

    it("removes the region header and attribution with the region's last route", () => {
        const $route1 = document.createElement("div");
        const $route2 = document.createElement("div");
        render.addActiveRoute($route1, auckland);
        render.addActiveRoute($route2, auckland);

        render.removeActiveRoute($route1, auckland);
        expect($regions.querySelectorAll(".region")).toHaveLength(1);
        expect($attributions.children).toHaveLength(1);

        render.removeActiveRoute($route2, auckland);
        expect($regions.children).toHaveLength(0);
        expect($attributions.children).toHaveLength(0);
    });
});

describe("Render.renderFilterDropdown", () => {
    it("hides the dropdown when there are no results", () => {
        const render = new Render();
        const $dropdown = document.createElement("div");
        render.renderFilterDropdown($dropdown, aucklandRoutes.slice(0, 1).map(toSearchRoute), () => {});

        render.renderFilterDropdown($dropdown, [], () => {});

        expect($dropdown.classList.contains("show")).toBe(false);
        expect($dropdown.children).toHaveLength(0);
    });

    it("shows at most 20 results", () => {
        const render = new Render();
        const $dropdown = document.createElement("div");
        const routes = aucklandRoutes.map(toSearchRoute);
        expect(routes).toHaveLength(21);

        render.renderFilterDropdown($dropdown, routes, () => {});

        expect($dropdown.classList.contains("show")).toBe(true);
        expect($dropdown.children).toHaveLength(20);
        expect($dropdown.children[0].querySelector(".short.name")?.textContent).toBe(routes[0].shortName);
    });
});
