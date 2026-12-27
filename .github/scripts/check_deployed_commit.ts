import { readFileSync } from "node:fs";

const ATTEMPTS = 24;
const RETRY_DELAY_MS = 5 * 1000;

/**
 * Check that the site Wrangler just deployed serves the given commit. Retries, because a deploy
 * takes a while to reach every Cloudflare location.
 */
async function main(): Promise<void> {
    const [wranglerOutputPath, commitSha] = process.argv.slice(2);
    if (!wranglerOutputPath || !commitSha) {
        console.error("Usage: node check_deployed_commit.ts <wranglerOutputPath> <commitSha>");
        process.exit(1);
    }

    const url = findDeployedUrl(wranglerOutputPath);
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
        const problem = await findProblem(url, commitSha);
        if (!problem) {
            console.log(`${url} serves ${commitSha}`);
            return;
        }
        console.log(`Attempt ${attempt}/${ATTEMPTS}: ${problem}`);
        if (attempt < ATTEMPTS) {
            await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
        }
    }
    console.error(`${url} doesn't serve ${commitSha}`);
    process.exit(1);
}

interface WranglerOutputEntry {
    type: string;
    targets?: string[];
}

/**
 * Read the workers.dev URL from the file Wrangler writes to WRANGLER_OUTPUT_FILE_PATH, which has
 * one JSON object per line.
 */
function findDeployedUrl(path: string): string {
    const entries: WranglerOutputEntry[] = readFileSync(path, "utf8").split("\n").filter(Boolean).map(line => JSON.parse(line));
    const targets = entries.find(entry => entry.type === "deploy")?.targets ?? [];
    const url = targets.find(target => /^https:\/\/[^/]+\.workers\.dev$/.test(target));
    if (!url) {
        throw new Error(`No workers.dev URL in the deploy's targets: ${JSON.stringify(targets)}`);
    }
    return url;
}

/** Returns why the site isn't serving the commit, or null if it is. */
async function findProblem(url: string, commitSha: string): Promise<string | null> {
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10 * 1000) });
        if (!res.ok) {
            return `HTTP ${res.status}`;
        }
        const html = await res.text();
        return html.includes(`<meta name="commit" content="${commitSha}">`) ? null : "serving a different commit";
    }
    catch (err) {
        return String(err);
    }
}

main();
