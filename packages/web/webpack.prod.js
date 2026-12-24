const path = require("path");
const { sentryWebpackPlugin } = require("@sentry/webpack-plugin");
const CnameWebpackPlugin = require("cname-webpack-plugin");
const Dotenv = require("dotenv-webpack");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const WebpackPwaManifest = require("webpack-pwa-manifest");
const WorkboxPlugin = require("workbox-webpack-plugin");

// Load .env and ../../.env
require("dotenv").config({ path: "../../.env" });
require("dotenv").config();

if (!process.env.PWA_BASE_URL) {
    throw new Error("PWA_BASE_URL is not defined");
}
const { PWA_BASE_URL } = process.env;

/**
 * Creates the Sentry release for this build, marks it deployed and uploads hidden source maps,
 * when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are set. The source maps are never
 * written to dist, so they aren't published.
 */
function sentryPlugins() {
    if (!process.env.SENTRY_AUTH_TOKEN) {
        return [];
    }
    return [
        sentryWebpackPlugin({
            authToken: process.env.SENTRY_AUTH_TOKEN,
            org: process.env.SENTRY_ORG,
            project: process.env.SENTRY_PROJECT,
            release: {
                // must match the release error_reporting.ts reports
                name: process.env.COMMIT_SHA || undefined,
                // error_reporting.ts already sets the release on its client
                inject: false,
                setCommits: { auto: true, ignoreMissing: true },
                deploy: { env: "production" },
            },
            // a Sentry outage shouldn't block a deploy
            errorHandler: err => console.warn(err),
            telemetry: false,
        }),
    ];
}

module.exports = {
    entry: {
        main: "./src/ts/index.ts",
    },
    resolve: {
        extensions: [".ts", ".tsx", ".js"],
    },
    output: {
        path: path.resolve(__dirname, "dist"),
        filename: "[name].[chunkhash].js",
        publicPath: "",
        clean: true,
    },
    // devtool: "source-map",
    module: {
        rules: [
            {
                test: /\.html$/,
                use: [
                    {
                        loader: `${path.dirname(require.resolve("html-webpack-plugin"))}/lib/loader.js`,
                        options: {
                            force: true,
                        },
                    },
                    {
                        loader: "string-replace-loader",
                        options: {
                            search: "=\"(../assets/[^\"]*)\"",
                            replace: "=\"<%= require('$1').default %>\"",
                            flags: "g",
                        },
                    },
                ],
            }, {
                test: /\.[j|t]sx?$/,
                use: "babel-loader",
                exclude: /node_modules/,
                resolve: {
                    fullySpecified: false,
                },
            }, {
                test: /\.(sass|scss|css)$/,
                use: [
                    {
                        loader: MiniCssExtractPlugin.loader,
                    },
                    {
                        loader: "css-loader",
                    },
                    {
                        loader: "postcss-loader",
                    },
                    {
                        loader: "sass-loader",
                    },
                ],
            }, {
                test: /\.(png|svg|jpg|gif|ico|xml)$/,
                use: [
                    {
                        loader: "file-loader",
                        options: {
                            name: "[name].[contenthash].[ext]",
                        },
                    },
                ],
            },
        ],
    },
    plugins: [
        new Dotenv({ path: "../../.env" }),
        new Dotenv(),
        new MiniCssExtractPlugin({
            filename: "style.[contenthash].css",
        }),
        new HtmlWebpackPlugin({
            scriptLoading: "defer",
            inject: false,
            hash: false,
            template: "./src/html/index.html",
            minify: {
                removeComments: true,
                collapseWhitespace: true,
                removeRedundantAttributes: true,
                removeEmptyAttributes: true,
                removeStyleLinkTypeAttributes: true,
                removeScriptTypeAttributes: true,
                minifyJS: true,
                minifyCSS: true,
                minifyURLs: true,
            },
        }),
        new WebpackPwaManifest(require("./web_manifest")),
        new WorkboxPlugin.GenerateSW(),
        new CnameWebpackPlugin({ domain: new URL(PWA_BASE_URL).hostname }),
        ...sentryPlugins(),
    ],
};

console.log(`Running production build for ${PWA_BASE_URL}`);
