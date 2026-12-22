// @ts-check
import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "happy-dom",
        setupFiles: ["src/ts/tests/setup.ts"],
        // the Api module reads these when it is imported
        env: {
            API_URL: "https://api.example.com/",
            WS_URL: "wss://api.example.com/",
        },
    },
});
