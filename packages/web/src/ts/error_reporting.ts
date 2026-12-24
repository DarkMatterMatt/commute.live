import {
    BrowserClient,
    dedupeIntegration,
    defaultStackParser,
    eventFiltersIntegration,
    getCurrentScope,
    globalHandlersIntegration,
    linkedErrorsIntegration,
    makeFetchTransport,
} from "@sentry/browser";

// Imported before the rest of the app, so this runs first and errors thrown while other modules
// load are reported too.

/**
 * Reports uncaught errors and unhandled promise rejections to Sentry, when the build has a DSN.
 */
function initErrorReporting(): void {
    const dsn = process.env.WEB_SENTRY_DSN;
    if (!dsn) {
        return;
    }

    // a client with only the integrations we use, instead of Sentry.init, keeps the bundle small
    const client = new BrowserClient({
        dsn,
        environment: process.env.NODE_ENV,
        release: process.env.COMMIT_SHA || undefined,
        transport: makeFetchTransport,
        stackParser: defaultStackParser,
        integrations: [
            // drops known noise, such as "Script error." from third-party scripts
            eventFiltersIntegration(),
            globalHandlersIntegration(),
            linkedErrorsIntegration(),
            dedupeIntegration(),
        ],
    });
    getCurrentScope().setClient(client);
    client.init();
}

initErrorReporting();
