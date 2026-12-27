import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import type { ParsedState } from "./state_migration";

export interface StoredState {
    /** empty if there is no stored state */
    data: Record<string, unknown>;
    source: "url" | "saved" | undefined;
}

/**
 * Read state from a share link's hash, falling back to storage.
 * @param getStorage only called if the hash has no state;
 *     returns undefined if localStorage is not working
 */
export function readState(locationHash: string, getStorage: () => Storage | undefined): StoredState {
    // trim leading # off location.hash
    const hash = locationHash.replace(/^#/, "");

    let data;
    let dataSource: "url" | "saved" | undefined;
    if (hash) {
        data = decompressFromEncodedURIComponent(hash);
        dataSource = data ? "url" : undefined;
    }
    const storage = data ? undefined : getStorage();
    if (!data && storage) {
        data = storage.getItem("state");
        dataSource = data ? "saved" : undefined;
    }
    return { data: data ? JSON.parse(data) : {}, source: dataSource };
}

/**
 * Save state to storage, or to the location's hash if there is no storage.
 * @param storage undefined if localStorage is not working
 */
export function writeState(state: ParsedState, storage: Storage | undefined, location: Pick<Location, "hash">): void {
    if (storage) {
        storage.setItem("state", JSON.stringify(state));
        location.hash = "";
    }
    else {
        // only keep active routes
        const activeState: ParsedState = {
            ...state,
            routes: state.routes.filter(r => r[1] === true),
        };
        location.hash = compressToEncodedURIComponent(JSON.stringify(activeState));
    }
}

/** Whether the stored settings turn dark mode on. */
export function isDarkMode({ data }: StoredState): boolean {
    const { settings } = data;
    return typeof settings === "object" && settings != null && "darkMode" in settings && settings.darkMode === true;
}
