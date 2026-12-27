import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { parse } from "dotenv";
import { defineConfig, type Plugin, type PluginOption } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const readEnvFile = (path: string) => existsSync(path) ? parse(readFileSync(path)) : {};

// Variables already in the environment win over ../../.env, which wins over this package's .env
const env = { ...readEnvFile(fromHere(".env")), ...readEnvFile(fromHere("../../.env")), ...process.env };

/** The environment variables the app reads through process.env. */
const APP_ENV_KEYS = ["API_URL", "WS_URL", "WEB_SENTRY_DSN", "COMMIT_SHA", "POSTHOG_KEY", "POSTHOG_HOST", "GMAPS_KEY"];

/** Replaces %NAME% placeholders in index.html. */
function htmlValues(): Plugin {
    const values: Record<string, string> = {
        API_HOST: env.API_URL ? new URL(env.API_URL).host : "",
        COMMIT_SHA: env.COMMIT_SHA ?? "",
        COMMIT_SHA_SHORT: env.COMMIT_SHA?.slice(0, 7) ?? "",
        LINK_GITHUB: env.LINK_GITHUB ?? "",
        LINK_GITHUB_CLIENT: env.LINK_GITHUB_CLIENT ?? "",
        LINK_GITHUB_SERVER: env.LINK_GITHUB_SERVER ?? "",
        PWA_BASE_URL: env.PWA_BASE_URL ?? "",
        YEAR: String(new Date().getUTCFullYear()),
    };
    return {
        name: "commutelive-html-values",
        transformIndexHtml: {
            order: "pre",
            handler: html => html.replace(/%([A-Z_]+)%/g, (match, key: string) => values[key] ?? match),
        },
    };
}

/** MapLibre's package marks its worker as free of side effects, but the worker starts itself. */
function maplibreWorkerSideEffects(): Plugin {
    return {
        name: "maplibre-worker-side-effects",
        transform(code, id) {
            return id.endsWith("maplibre-gl-worker.mjs") ? { code, moduleSideEffects: true } : null;
        },
    };
}

/** Writes version.json, which open tabs poll to find out a newer version is deployed. */
function versionFile(sha: string): Plugin {
    return {
        name: "commutelive-version",
        generateBundle() {
            this.emitFile({
                type: "asset",
                fileName: "version.json",
                // tabs still open on builds without BUILT_AT need publishedAt to update
                source: JSON.stringify({ sha, publishedAt: Date.now() }),
            });
        },
    };
}

/**
 * Creates the Sentry release for this build, marks it deployed and uploads hidden source maps,
 * when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are set. The source maps are deleted from
 * dist after the upload, so they aren't published.
 */
function sentryPlugins(): PluginOption {
    if (!env.SENTRY_AUTH_TOKEN) {
        return [];
    }
    return sentryVitePlugin({
        authToken: env.SENTRY_AUTH_TOKEN,
        org: env.SENTRY_ORG,
        project: env.SENTRY_PROJECT,
        release: {
            // must match the release error_reporting.ts reports
            name: env.COMMIT_SHA || undefined,
            // error_reporting.ts already sets the release on its client
            inject: false,
            setCommits: { auto: true, ignoreMissing: true },
            deploy: { env: "production" },
        },
        sourcemaps: {
            filesToDeleteAfterUpload: ["dist/**/*.map"],
        },
        // a Sentry outage shouldn't block a deploy
        errorHandler: err => console.warn(err),
        telemetry: false,
    });
}

export default defineConfig(({ command }) => {
    const isBuild = command === "build";
    const pwaBaseUrl = env.PWA_BASE_URL;
    if (isBuild && (!pwaBaseUrl || !env.API_URL)) {
        throw new Error("PWA_BASE_URL and API_URL must be set");
    }

    return {
        base: "./",
        define: {
            ...Object.fromEntries(APP_ENV_KEYS.map(key => [
                `process.env.${key}`,
                env[key] === undefined ? "undefined" : JSON.stringify(env[key]),
            ])),
            "process.env.BUILT_AT": JSON.stringify(String(Date.now())),
        },
        server: {
            host: true,
            port: 8080,
        },
        css: {
            preprocessorOptions: {
                // the stylesheets still use @import rather than @use
                scss: { silenceDeprecations: ["import"] },
            },
        },
        build: {
            rolldownOptions: {
                input: { index: fromHere("index.html"), offline: fromHere("offline.html") },
            },
            // keep icons and other assets as files rather than data URLs
            assetsInlineLimit: 0,
            sourcemap: env.SENTRY_AUTH_TOKEN ? "hidden" : false,
        },
        worker: {
            // MapLibre starts its worker as a module
            format: "es",
            plugins: () => [maplibreWorkerSideEffects()],
        },
        experimental: {
            renderBuiltUrl(filename, { hostType }) {
                // link previews need an absolute URL for the image
                if (hostType === "html" && filename.includes("open_graph_image") && pwaBaseUrl) {
                    return pwaBaseUrl + filename;
                }
                return undefined;
            },
        },
        plugins: [
            htmlValues(),
            VitePWA({
                // index.ts registers the service worker
                injectRegister: false,
                filename: "service-worker.js",
                manifest: {
                    name: "Commute.live",
                    short_name: "Commute.live",
                    description: "Commute.live provides real-time tracking for buses, trains and ferries.",
                    theme_color: "#2e7699",
                    background_color: "#2e7699",
                    orientation: "portrait",
                    display: "standalone",
                    scope: pwaBaseUrl,
                    start_url: pwaBaseUrl,
                },
                pwaAssets: {
                    image: "src/assets/icon_maskable_rounded.png",
                    // write the icons to the top of dist, rather than mirroring the image's folder
                    integration: { publicDir: fromHere("src/assets"), outDir: fromHere("dist") },
                    // the image is already rounded and maskable, so it is only resized
                    preset: {
                        transparent: { sizes: [72, 96, 128, 144, 152, 192, 384, 512], padding: 0 },
                        maskable: { sizes: [512], padding: 0, resizeOptions: { background: "transparent" } },
                        apple: { sizes: [120, 180], padding: 0, resizeOptions: { background: "transparent" } },
                    },
                },
                workbox: {
                    // the Sentry plugin deletes the app's hidden source maps, but not these
                    sourcemap: false,
                    skipWaiting: true,
                    clientsClaim: true,
                    // no html except the offline page: navigations always go to the network
                    globPatterns: ["**/*.{js,css,ico,png,svg,xml}", "offline.html"],
                    globIgnores: ["version.json"],
                    navigateFallback: null,
                    runtimeCaching: [
                        { urlPattern: ({ url }) => url.pathname.endsWith("/version.json"), handler: "NetworkOnly" },
                        {
                            urlPattern: ({ request }) => request.mode === "navigate",
                            handler: "NetworkOnly",
                            options: { precacheFallback: { fallbackURL: "offline.html" } },
                        },
                    ],
                },
            }),
            ...(isBuild ? [versionFile(env.COMMIT_SHA ?? "")] : []),
            sentryPlugins(),
        ],
    };
});
