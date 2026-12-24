import type { Id } from "@commutelive/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Api from "../api";
import { FakeWebSocket } from "./fakes/websocket";
import { toId } from "./fixtures/api";

const route70 = toId("NZL_AKL|70");
const route25B = toId("NZL_AKL|25B");

const subscribe = (id: Id, seq: number) => ({ route: "subscribe", id, seq });

function createApi() {
    const sockets: FakeWebSocket[] = [];
    const api = new Api({
        apiUrl: "https://api.example.com/",
        wsUrl: "wss://api.example.com/",
        fetch: async () => new Response(null, { status: 404 }),
        createWebSocket: url => {
            const ws = new FakeWebSocket(url);
            sockets.push(ws);
            return ws;
        },
    });
    return { api, sockets };
}

describe("Api WebSocket", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("sends subscriptions made before connecting once it opens", () => {
        const { api, sockets } = createApi();
        api.subscribe(route70);
        api.wsConnect();
        api.subscribe(route25B);
        expect(sockets[0].url).toBe("wss://api.example.com/");
        expect(sockets[0].sent).toEqual([]);

        sockets[0].open();

        expect(sockets[0].sent).toEqual([subscribe(route70, 0), subscribe(route25B, 1)]);
    });

    it("sends new subscriptions while open, ignoring duplicates", () => {
        const { api, sockets } = createApi();
        api.wsConnect();
        sockets[0].open();

        api.subscribe(route70);
        api.subscribe(route70);
        api.unsubscribe(route70);
        api.unsubscribe(route70);

        expect(sockets[0].sent).toEqual([subscribe(route70, 0), { route: "unsubscribe", id: route70, seq: 1 }]);
    });

    it("reconnects after an unclean close and subscribes again", () => {
        const { api, sockets } = createApi();
        const onReconnect = vi.fn();
        api.onWebSocketReconnect(onReconnect);
        api.subscribe(route70);
        api.wsConnect();
        sockets[0].open();
        api.subscribe(route25B);

        sockets[0].drop();
        vi.advanceTimersByTime(499);
        expect(sockets).toHaveLength(1);
        vi.advanceTimersByTime(1);
        sockets[1].open();

        expect(sockets[1].sent).toEqual([subscribe(route70, 2), subscribe(route25B, 3)]);
        expect(onReconnect).toHaveBeenCalledOnce();
    });

    it("passes on messages with a status and a route", () => {
        const { api, sockets } = createApi();
        const onMessage = vi.fn();
        api.onMessage(onMessage);
        api.wsConnect();
        sockets[0].open();

        const vehicle = { status: "success", route: "live/vehicle", id: route70 };
        sockets[0].receive({ route: "live/vehicle", id: route70 });
        sockets[0].receive({ status: "success", id: route70 });
        sockets[0].receive(vehicle);

        expect(onMessage.mock.calls).toEqual([[vehicle]]);
    });

    it("sends a ping every 5 seconds", () => {
        const { api, sockets } = createApi();
        api.wsConnect();
        sockets[0].open();

        vi.advanceTimersByTime(10_000);

        expect(sockets[0].sent).toEqual([{ route: "ping", seq: 0 }, { route: "ping", seq: 1 }]);
    });
});
