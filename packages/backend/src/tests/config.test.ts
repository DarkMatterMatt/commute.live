import { loadConfig } from "../config";

const requiredEnv = {
    AUCKLAND_TRANSPORT_KEY_DVS: "akl-dvs-key",
    AUCKLAND_TRANSPORT_KEY_PTD: "akl-ptd-key",
    NSW_KEY: "nsw-key",
};

describe("loadConfig", () => {
    it("groups API keys by region and applies defaults", () => {
        const config = loadConfig(requiredEnv);

        expect(config).toEqual({
            apiKeys: {
                aucklandTransport: { dvs: "akl-dvs-key", ptd: "akl-ptd-key" },
                nsw: "nsw-key",
            },
            cacheDir: "cache",
            commit: undefined,
            enabledRegions: "all",
            fetchUrlWhenLoaded: undefined,
            logFormat: "%DATE%.log",
            port: 9001,
            sentryDsn: undefined,
            ssl: undefined,
        });
    });

    it("throws when a required variable is missing", () => {
        const env = { ...requiredEnv, NSW_KEY: undefined };

        expect(() => loadConfig(env)).toThrow("NSW_KEY is missing");
    });

    it("reads the build commit from COMMIT_SHA", () => {
        const env = { ...requiredEnv, COMMIT_SHA: "4f5dc0fddc6459ad166c1ee3ec9fad031b289f53" };

        expect(loadConfig(env).commit).toBe("4f5dc0fddc6459ad166c1ee3ec9fad031b289f53");
    });

    it("treats an empty COMMIT_SHA as unset", () => {
        const env = { ...requiredEnv, COMMIT_SHA: "" };

        expect(loadConfig(env).commit).toBeUndefined();
    });
});
