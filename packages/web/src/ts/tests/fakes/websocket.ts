/**
 * Records sent messages. Tests open, close and send messages to it by hand.
 */
export class FakeWebSocket extends EventTarget implements WebSocket {
    public readonly CONNECTING = 0;

    public readonly OPEN = 1;

    public readonly CLOSING = 2;

    public readonly CLOSED = 3;

    public binaryType: BinaryType = "blob";

    public readonly bufferedAmount = 0;

    public readonly extensions = "";

    public readonly protocol = "";

    public onclose = null;

    public onerror = null;

    public onmessage = null;

    public onopen = null;

    public readyState = this.CONNECTING;

    public readonly sent: unknown[] = [];

    public constructor(public readonly url: string) {
        super();
    }

    public send(data: string): void {
        this.sent.push(JSON.parse(data));
    }

    public close(): void {
        this.readyState = this.CLOSED;
    }

    public open(): void {
        this.readyState = this.OPEN;
        this.dispatchEvent(new Event("open"));
    }

    public receive(data: object): void {
        this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(data) }));
    }

    public drop(): void {
        this.readyState = this.CLOSED;
        this.dispatchEvent(new CloseEvent("close", { wasClean: false }));
    }
}
