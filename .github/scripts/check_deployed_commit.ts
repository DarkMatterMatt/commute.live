const ATTEMPTS = 24;
const RETRY_DELAY_MS = 5 * 1000;

/**
 * Check that the site at the given URL serves the given commit. Retries, because a deploy
 * takes a while to reach every Cloudflare location.
 */
async function main(): Promise<void> {
    const [url, commitSha] = process.argv.slice(2);
    if (!url || !commitSha) {
        console.error("Usage: node check_deployed_commit.ts <url> <commitSha>");
        process.exit(1);
    }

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
