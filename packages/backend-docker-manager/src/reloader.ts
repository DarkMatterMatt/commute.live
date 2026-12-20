import type * as DockerApi from "./docker.js";
import { error, log } from "./log.js";

interface WorkerReloaderOpts {
    workerImage: string;
    workerName: string;
    workerCallbackPort: number;
    maxMemoryInBytes: null | number;
    bootTimeoutMs: number;
    docker: Pick<typeof DockerApi, "pullImage" | "removeWorker" | "renameStartingContainer" | "startWorker">;
    getWorkerEnv: () => Promise<Record<string, string>>;
    sleep: (ms: number) => Promise<void>;
}

export class WorkerReloader {
    private reloading = false;
    private restartQueued = false;
    private onWorkerLoad: null | (() => void) = null;

    public constructor(
        private readonly opts: WorkerReloaderOpts,
    ) {}

    public async requestReload(): Promise<void> {
        if (this.reloading) {
            this.restartQueued = true;
            return;
        }

        this.reloading = true;
        this.restartQueued = false;
        try {
            await this.gracefullyReloadWorker();
        }
        catch (err) {
            error("Failed to reload worker", err);
        }
        finally {
            this.reloading = false;
        }

        if (this.restartQueued) {
            await this.requestReload();
        }
    }

    /**
     * Called when the new worker reports that it has loaded.
     */
    public workerLoaded(): void {
        this.onWorkerLoad?.();
    }

    private async gracefullyReloadWorker(): Promise<void> {
        const { docker, workerImage, workerName } = this.opts;

        // this will be resolved when the worker is loaded
        const loaded = new Promise<"loaded">(res => this.onWorkerLoad = () => res("loaded"));

        try {
            if (workerImage.includes("/")) {
                log("Downloading updates");
                await docker.pullImage(workerImage);
            }
            else {
                log(`Using local image: ${workerImage}`);
            }

            // start new worker
            log("Starting new worker");
            await docker.removeWorker(`${workerName}-starting`);
            await docker.startWorker(
                workerImage,
                `${workerName}-starting`,
                await this.opts.getWorkerEnv(),
                `http://localhost:${this.opts.workerCallbackPort}/`,
                this.opts.maxMemoryInBytes,
            );

            // wait for worker to load
            log("Waiting for new worker to load");
            const timedOut = this.opts.sleep(this.opts.bootTimeoutMs).then(() => "timedOut" as const);
            if (await Promise.race([loaded, timedOut]) === "timedOut") {
                // the old worker keeps serving requests
                error(`New worker didn't load within ${this.opts.bootTimeoutMs}ms, removing it`);
                await docker.removeWorker(`${workerName}-starting`);
                return;
            }
        }
        finally {
            this.onWorkerLoad = null;
        }

        // stop and remove old worker
        log("Stopping old worker");
        await docker.removeWorker(workerName);

        // rename new "starting" worker to the actual worker name
        await docker.renameStartingContainer(workerName);
        log("Finished graceful reload");
    }
}
