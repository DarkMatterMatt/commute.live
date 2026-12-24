// @ts-check
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "src/ts/tests/visual",
    testMatch: "*.visual.ts",
    snapshotPathTemplate: "{testDir}/snapshots/{arg}{ext}",
    outputDir: "visual_results",
    forbidOnly: !!process.env.CI,
    reporter: "list",
    use: {
        ...devices["Desktop Chrome"],
        // Service workers would fetch the app themselves, out of reach of the test's request routing
        serviceWorkers: "block",
    },
    expect: {
        toHaveScreenshot: { maxDiffPixels: 0 },
    },
});
