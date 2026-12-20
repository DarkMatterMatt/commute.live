import http from "node:http";
import { containerExists, pullImage, removeWorker, renameStartingContainer, startWorker } from "./docker.js";
import { getEnv, getWorkerEnv } from "./env.js";
import { log } from "./log.js";
import { WorkerReloader } from "./reloader.js";
import { createHttpServer, createHttpsServer, createWebhookMiddleware } from "./webhook.js";

function startInternalListener(workerCallbackPort: number, reload: () => void, workerLoaded: () => void) {
    http.createServer((req, res) => {
        if (req.url === "/reload") {
            // development/debugging request to reload the worker
            // not exposed externally
            reload();
            res.writeHead(204);
            res.end();
            return;
        }

        // listen for workers being loaded
        workerLoaded();
        res.writeHead(204);
        res.end();
    }).listen(workerCallbackPort);
}

(async () => {
    const env = await getEnv();

    const reloader = new WorkerReloader({
        workerImage: env.MANAGER_WORKER_IMAGE,
        workerName: env.MANAGER_WORKER_NAME,
        workerCallbackPort: env.MANAGER_INTERNAL_PORT,
        maxMemoryInBytes: env.MANAGER_WORKER_MAX_MEMORY ?? null,
        bootTimeoutMs: env.MANAGER_WORKER_BOOT_TIMEOUT,
        docker: { pullImage, removeWorker, renameStartingContainer, startWorker },
        getWorkerEnv,
        sleep: ms => new Promise(res => setTimeout(res, ms)),
    });
    const reload = () => reloader.requestReload();

    // listen for workers being loaded
    log("Starting internal listener");
    startInternalListener(env.MANAGER_INTERNAL_PORT, reload, () => reloader.workerLoaded());

    // get middleware for handling GitHub webhooks
    const middleware = createWebhookMiddleware(
        env.MANAGER_GITHUB_WEBHOOK_SECRET,
        env.MANAGER_WORKER_IMAGE,
        reload,
    );

    // create server for handling GitHub webhooks
    log("Starting webhook server");
    if (env.MANAGER_USE_SSL) {
        createHttpsServer(
            env.MANAGER_PORT,
            env.MANAGER_SSL_CERT_FILE!,
            env.MANAGER_SSL_KEY_FILE!,
            env.MANAGER_SSL_CERT_CHECK_FREQ,
            middleware,
        );
    }
    else {
        createHttpServer(env.MANAGER_PORT, middleware);
    }

    // make sure the worker exists (note that this doesn't start a stopped worker)
    if (!await containerExists(env.MANAGER_WORKER_NAME)) {
        log("Starting worker");
        await reload();
    }

    log("Initialization complete");
})();
