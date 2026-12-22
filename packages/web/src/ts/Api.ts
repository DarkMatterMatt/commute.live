import { createPromise, type Id, type IpLocationResult, type LatLng, type ListRouteResult, type ListRoutesResult, memo, type PartialRegionsDataResult, type PartialRouteDataResult, type PartialRoutesDataResult, type RegionCode, type RegionDataResult, type RegionsDataResult, type RouteDataResult, type TimerId } from "@commutelive/common";

let instance: Api | null = null;

/**
 * The response didn't fully arrive, for example because the device went offline.
 */
export class NetworkError extends Error {
    public readonly name = "NetworkError";
}

const createFetchJson = (fetch: typeof globalThis.fetch) => async (...args: Parameters<typeof fetch>) => {
    // built first, so an invalid request isn't mistaken for a network failure
    const request = new Request(...args);
    let response: Response;
    let body: string;
    try {
        response = await fetch(request);
        body = await response.text();
    }
    catch (err) {
        // fetch and body reads reject with a TypeError when the network fails
        if (err instanceof TypeError) {
            throw new NetworkError(`Failed fetching ${request.url}`, { cause: err });
        }
        throw err;
    }
    try {
        return JSON.parse(body);
    }
    catch (err) {
        throw new Error(`Got an invalid response (HTTP ${response.status}) from ${request.url}`, { cause: err });
    }
};

export interface ApiOptions {
    apiUrl: string;
    wsUrl: string;
    fetch: typeof globalThis.fetch;
    createWebSocket: (url: string) => WebSocket;
}

class Api {
    private ws: WebSocket | null = null;

    private apiUrl: string;

    private wsUrl: string;

    private fetch: typeof globalThis.fetch;

    private fetchJson: ReturnType<typeof createFetchJson>;

    private fetchJsonMemo: ReturnType<typeof createFetchJson>;

    private createWebSocket: (url: string) => WebSocket;

    private wsSeq = 0;

    private webSocketConnectedPreviously = false;

    private _onWebSocketReconnect: ((ws: WebSocket, ev: Event) => void) | null = null;

    private _onMessage: ((data: Record<string, any>) => void) | null = null;

    private promiseWsConnect: Promise<void>;

    private resolveWhenWsConnect: ((value?: void | Promise<void>) => void);

    private subscriptions: Id[] = [];

    public constructor({ apiUrl, wsUrl, fetch, createWebSocket }: ApiOptions) {
        this.apiUrl = apiUrl;
        this.wsUrl = wsUrl;
        // wrapped because the browser's fetch throws when called as a method of Api
        this.fetch = (input, init) => fetch(input, init);
        this.fetchJson = createFetchJson(fetch);
        this.fetchJsonMemo = memo(this.fetchJson);
        this.createWebSocket = createWebSocket;

        const [promiseWsConnect, resolveWhenWsConnect] = createPromise<void>();
        this.promiseWsConnect = promiseWsConnect;
        this.resolveWhenWsConnect = resolveWhenWsConnect;
    }

    public static getInstance(): Api {
        if (instance == null) {
            if (!process.env.API_URL || !process.env.WS_URL) {
                throw new Error("API_URL and WS_URL must be set");
            }
            instance = new Api({
                apiUrl: process.env.API_URL,
                wsUrl: process.env.WS_URL,
                fetch,
                createWebSocket: url => new WebSocket(url),
            });
        }
        return instance;
    }

    private async query<T>(path: string, params?: Record<string, string>, cache = true): Promise<T> {
        const queryStr = params == null ? "" : `?${new URLSearchParams(params)}`;
        const response = await (cache ? this.fetchJsonMemo : this.fetchJson)(this.apiUrl + path + queryStr);
        if (response.status !== "success") {
            throw new Error(`Failed querying API: ${path}${queryStr}`);
        }
        return response;
    }

    /**
     * Test if there is a working connection to the API.
     */
    public async isOnline(): Promise<boolean> {
        try {
            const result = await this.fetch(`${this.apiUrl}generate204`);
            if (result.status === 204) {
                return true;
            }
            throw new Error(`Unexpected status code: ${result.status} ${result.statusText}`);
        }
        catch (err) {
            console.warn("Failed querying API", err);
            return false;
        }
    }

    /**
     * Returns the closest region to the current IP address. Used when first visiting commute.live
     */
    public async queryIpLocation(): Promise<null | LatLng> {
        try {
            const response = await this.query<{ result: IpLocationResult }>("iplocation");
            return response.result.userLocation;
        }
        catch (err) {
            if (err instanceof Error && err.message.includes("Failed querying API")) {
                // this is raised when the IP address cannot be resolved,
                // e.g. due to a private IP during development
                console.warn("Failed guessing region by IP address");
                return null;
            }
            throw err;
        }
    }

    public async queryRegion(regionCode: RegionCode): Promise<RegionDataResult> {
        const regions = await this.queryRegions();
        const region = regions.find(r => r.code === regionCode);
        if (region == null) {
            throw new Error(`Region not found: ${regionCode}`);
        }
        return region;
    }

    public async queryRegions(regionCodes?: RegionCode[]): Promise<RegionsDataResult> {
        const response = await this.query<PartialRegionsDataResult<keyof RegionDataResult>>("regions", {
            fields: "", // all fields
            regions: "", // all regions
        });

        if (regionCodes == null) {
            return response.regions;
        }

        const result = response.regions.filter(r => regionCodes.includes(r.code));
        if (result.length === regionCodes.length) {
            return result;
        }

        // try to fetch the missing regions (usually hidden regions, or might be old region codes)
        const missingRegions = regionCodes.filter(c => !result.some(r => r.code === c));
        const newResponse = await this.query<PartialRegionsDataResult<keyof RegionDataResult>>("regions", {
            fields: "", // all fields
            regions: missingRegions.join(","),
        });

        if (newResponse.unknown.length > 0) {
            console.warn("Some regions were not found", newResponse.unknown);
        }

        return [...result, ...newResponse.regions];
    }

    public async listRoutes(region: RegionCode): Promise<readonly ListRouteResult[]> {
        const response = await this.query<ListRoutesResult>("list", { region });
        return response.routes;
    }

    public async queryRoute<T extends keyof RouteDataResult>(
        id: Id,
        fields: T[],
    ): Promise<PartialRouteDataResult<T>> {
        const query: Record<string, string> = {
            fields: fields.join(","),
            routeIds: id,
        };
        const shouldCache = !fields.includes("vehicles" as T);
        const response = await this.query<PartialRoutesDataResult<T>>("routes", query, shouldCache);
        if (response.routes.length === 0) {
            throw new Error(`Route not found: ${id}`);
        }
        return response.routes[0];
    }

    public async queryRoutes<T extends keyof RouteDataResult>(
        ids: Id[],
        fields: T[],
    ): Promise<readonly PartialRouteDataResult<T>[]> {
        const shouldCache = !fields.includes("vehicles" as T);
        const response = await this.query<PartialRoutesDataResult<T>>("routes", {
            fields: fields.join(","),
            routeIds: ids.join(","),
        }, shouldCache);
        if (response.unknown?.length) {
            console.warn("Some routes were not found", response.unknown);
        }
        return response.routes;
    }

    private wsSend(data: Record<string, any>): void {
        if (this.ws == null || this.ws.readyState !== this.ws.OPEN) {
            throw new Error("WebSocket is not connected");
        }
        const seq = this.wsSeq++;
        this.ws.send(JSON.stringify({ ...data, seq }));
    }

    public wsConnect(): Promise<void> {
        const ws = this.ws = this.createWebSocket(this.wsUrl);
        let wsHeartbeatInterval: TimerId;

        ws.addEventListener("open", ev => {
            this.resolveWhenWsConnect();

            this.subscriptions.forEach(id => {
                this.wsSend({ route: "subscribe", id });
            });

            if (this.webSocketConnectedPreviously && this._onWebSocketReconnect !== null) {
                this._onWebSocketReconnect(ws, ev);
            }
            this.webSocketConnectedPreviously = true;

            // send a heartbeat every 5 seconds
            wsHeartbeatInterval = setInterval(() => {
                this.wsSend({ route: "ping" });
            }, 5000);
        });

        ws.addEventListener("close", ev => {
            if (!ev.wasClean) {
                console.warn("WebSocket closed", ev);
            }
            clearInterval(wsHeartbeatInterval);
            setTimeout(() => this.wsConnect(), 500);
        });

        ws.addEventListener("message", ev => {
            if (this._onMessage === null) return;
            const data = JSON.parse(ev.data);
            if (!data.status || !data.route) return;
            this._onMessage(data as Record<string, any>);
        });

        return this.promiseWsConnect;
    }

    public subscribe(id: Id): void {
        if (this.subscriptions.includes(id)) {
            return;
        }

        this.subscriptions.push(id);
        if (this.ws != null && this.ws.readyState === this.ws.OPEN) {
            this.wsSend({ route: "subscribe", id });
        }
    }

    public unsubscribe(id: Id): void {
        if (!this.subscriptions.includes(id)) {
            return;
        }

        this.subscriptions = this.subscriptions.filter(n => n !== id);
        if (this.ws != null && this.ws.readyState === this.ws.OPEN) {
            this.wsSend({ route: "unsubscribe", id });
        }
    }

    public onWebSocketReconnect(listener: (ws: WebSocket, ev: Event) => void): void {
        this._onWebSocketReconnect = listener;
    }

    public onMessage(listener: (data: Record<string, any>) => void): void {
        this._onMessage = listener;
    }
}

export default Api;

export const api = Api.getInstance();
