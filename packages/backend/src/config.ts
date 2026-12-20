import { accessSync, constants } from "node:fs";
import { bool, cleanEnv, EnvMissingError, makeValidator, port, type ReporterOptions, str } from "envalid";
import type { RegionApiKeys } from "~/datasources/";
import type { SslConfig } from "~/server/";

const dir = makeValidator(x => (accessSync(x, constants.R_OK), x));
const file = makeValidator(x => (accessSync(x, constants.R_OK), x));

export interface Config {
    apiKeys: RegionApiKeys;
    cacheDir: string;
    commit: string | undefined;
    enabledRegions: "all" | string[];
    fetchUrlWhenLoaded: string | undefined;
    logFormat: string;
    port: number;
    sentryDsn: string | undefined;
    ssl: SslConfig | undefined;
}

function throwOnErrors<T>({ errors }: ReporterOptions<T>): void {
    const messages = Object.entries(errors)
        .flatMap(([name, err]) => err instanceof Error ? [`${name} is ${describeError(err)}`] : []);
    if (messages.length > 0) {
        throw new Error(`Invalid environment variables. ${messages.join("; ")}`);
    }
}

function describeError(err: Error): string {
    return err instanceof EnvMissingError ? "missing" : `invalid: ${err.message}`;
}

/**
 * Reads and validates the backend's configuration. Throws if a variable is missing or invalid.
 */
export function loadConfig(env: Record<string, string | undefined>): Config {
    const raw = cleanEnv(env, {
        ENABLED_REGIONS: makeValidator(x => x ? x.split(",") : "all")({ default: "all" }),
        AUCKLAND_TRANSPORT_KEY_DVS: str(),
        AUCKLAND_TRANSPORT_KEY_PTD: str(),
        NSW_KEY: str(),
        CACHE_DIR: dir({ default: "cache" }),
        COMMIT_SHA: str({ default: undefined }),
        FETCH_URL_WHEN_LOADED: str({ default: undefined }),
        LOG_FORMAT: str({ default: "%DATE%.log" }),
        PORT: port({ default: 9001 }),
        SENTRY_DSN: str({ default: undefined }),
        SSL_CERT_FILE: file({ default: undefined }),
        SSL_KEY_FILE: file({ default: undefined }),
        USE_SSL: bool({ default: false }),
    }, { reporter: throwOnErrors });

    return {
        apiKeys: {
            aucklandTransport: {
                dvs: raw.AUCKLAND_TRANSPORT_KEY_DVS,
                ptd: raw.AUCKLAND_TRANSPORT_KEY_PTD,
            },
            nsw: raw.NSW_KEY,
        },
        cacheDir: raw.CACHE_DIR,
        // the Docker image sets COMMIT_SHA to an empty string when it's built without one
        commit: raw.COMMIT_SHA || undefined,
        enabledRegions: raw.ENABLED_REGIONS,
        fetchUrlWhenLoaded: raw.FETCH_URL_WHEN_LOADED,
        logFormat: raw.LOG_FORMAT,
        port: raw.PORT,
        sentryDsn: raw.SENTRY_DSN || undefined,
        ssl: raw.USE_SSL ? getSslConfig(raw.SSL_CERT_FILE, raw.SSL_KEY_FILE) : undefined,
    };
}

function getSslConfig(certFile: string | undefined, keyFile: string | undefined): SslConfig {
    if (certFile == null || keyFile == null) {
        throw new Error("SSL_CERT_FILE and SSL_KEY_FILE must be set when USE_SSL is true.");
    }
    return { certFile, keyFile };
}
