import { describe, expect, it } from "@jest/globals";
import { WorkerReloader } from "../reloader";

const WORKER_IMAGE = "ghcr.io/darkmattermatt/commute.live:main";
const WORKER_NAME = "commute.live-worker";
const STARTING_NAME = "commute.live-worker-starting";

interface FakeDockerOpts {
    calls: string[][];
    onStart: () => void;
    onRemove: (name: string) => void;
    pullError: Error | undefined;
}

function aFakeDocker({ calls, onStart, onRemove, pullError }: FakeDockerOpts) {
    return {
        pullImage: async (image: string) => {
            calls.push(["pull", image]);
            if (pullError != null) {
                const err = pullError;
                pullError = undefined;
                throw err;
            }
        },
        removeWorker: async (name: string) => {
            calls.push(["remove", name]);
            onRemove(name);
            return true;
        },
        renameStartingContainer: async (name: string) => {
            calls.push(["rename", name]);
        },
        startWorker: async (_image: string, name: string) => {
            calls.push(["start", name]);
            onStart();
            return "container-id";
        },
    };
}

describe("WorkerReloader.requestReload", () => {
    it("replaces the old worker once the new one loads", async () => {
        const calls: string[][] = [];
        const reloader: WorkerReloader = new WorkerReloader({
            workerImage: WORKER_IMAGE,
            workerName: WORKER_NAME,
            workerCallbackPort: 8080,
            maxMemoryInBytes: null,
            bootTimeoutMs: 15 * 60 * 1000,
            docker: aFakeDocker({
                calls,
                onStart: () => reloader.workerLoaded(),
                onRemove: () => {},
                pullError: undefined,
            }),
            getWorkerEnv: async () => ({}),
            sleep: () => new Promise(() => {}),
        });

        await reloader.requestReload();

        expect(calls).toEqual([
            ["pull", WORKER_IMAGE],
            ["remove", STARTING_NAME],
            ["start", STARTING_NAME],
            ["remove", WORKER_NAME],
            ["rename", WORKER_NAME],
        ]);
    });

    it("removes a new worker that doesn't load in time and keeps the old one", async () => {
        const calls: string[][] = [];
        const reloader = new WorkerReloader({
            workerImage: WORKER_IMAGE,
            workerName: WORKER_NAME,
            workerCallbackPort: 8080,
            maxMemoryInBytes: null,
            bootTimeoutMs: 15 * 60 * 1000,
            docker: aFakeDocker({ calls, onStart: () => {}, onRemove: () => {}, pullError: undefined }),
            getWorkerEnv: async () => ({}),
            sleep: async () => {},
        });

        await reloader.requestReload();

        expect(calls).toEqual([
            ["pull", WORKER_IMAGE],
            ["remove", STARTING_NAME],
            ["start", STARTING_NAME],
            ["remove", STARTING_NAME],
        ]);
    });

    it("waits until a reload has finished before running one requested during it", async () => {
        const calls: string[][] = [];
        let requestedDuringReload = false;
        const reloader: WorkerReloader = new WorkerReloader({
            workerImage: WORKER_IMAGE,
            workerName: WORKER_NAME,
            workerCallbackPort: 8080,
            maxMemoryInBytes: null,
            bootTimeoutMs: 15 * 60 * 1000,
            docker: aFakeDocker({
                calls,
                onStart: () => reloader.workerLoaded(),
                onRemove: name => {
                    // another webhook arrives while the old worker is being replaced
                    if (name === WORKER_NAME && !requestedDuringReload) {
                        requestedDuringReload = true;
                        void reloader.requestReload();
                    }
                },
                pullError: undefined,
            }),
            getWorkerEnv: async () => ({}),
            sleep: () => new Promise(() => {}),
        });

        await reloader.requestReload();

        const oneReload = [
            ["pull", WORKER_IMAGE],
            ["remove", STARTING_NAME],
            ["start", STARTING_NAME],
            ["remove", WORKER_NAME],
            ["rename", WORKER_NAME],
        ];
        expect(calls).toEqual([...oneReload, ...oneReload]);
    });

    it("still runs a reload requested during one that fails", async () => {
        const calls: string[][] = [];
        const reloader: WorkerReloader = new WorkerReloader({
            workerImage: WORKER_IMAGE,
            workerName: WORKER_NAME,
            workerCallbackPort: 8080,
            maxMemoryInBytes: null,
            bootTimeoutMs: 15 * 60 * 1000,
            docker: aFakeDocker({
                calls,
                onStart: () => reloader.workerLoaded(),
                onRemove: () => {},
                pullError: new Error("pull failed"),
            }),
            getWorkerEnv: async () => ({}),
            sleep: () => new Promise(() => {}),
        });

        const failingReload = reloader.requestReload();
        void reloader.requestReload();

        await failingReload;
        expect(calls).toEqual([
            ["pull", WORKER_IMAGE],
            ["pull", WORKER_IMAGE],
            ["remove", STARTING_NAME],
            ["start", STARTING_NAME],
            ["remove", WORKER_NAME],
            ["rename", WORKER_NAME],
        ]);
    });
});
