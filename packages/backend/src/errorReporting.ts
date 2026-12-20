export type ErrorReporter = (label: string, message: string, moreObjects: unknown[]) => void;

interface ThrottledReporterOpts {
    captureException: (err: Error, extra: Record<string, unknown>) => void;
    captureMessage: (message: string, extra: Record<string, unknown>) => void;
    now: () => number;
    /** Report each distinct error at most once in this many milliseconds. */
    minIntervalMs: number;
}

/**
 * Reports errors logged by the backend, sending each distinct label and message at most once per
 * `minIntervalMs`, so a failure that repeats on every poll doesn't use up the error quota.
 */
export function createThrottledReporter(opts: ThrottledReporterOpts): ErrorReporter {
    const lastReported = new Map<string, number>();

    return (label, message, moreObjects) => {
        const key = `${label}: ${message}`;
        const now = opts.now();
        const last = lastReported.get(key);
        if (last != null && now - last < opts.minIntervalMs) {
            return;
        }
        lastReported.set(key, now);

        const err = moreObjects.find(o => o instanceof Error);
        const extra = { label, message, moreObjects: moreObjects.filter(o => o !== err) };
        if (err instanceof Error) {
            opts.captureException(err, extra);
        }
        else {
            opts.captureMessage(key, extra);
        }
    };
}
