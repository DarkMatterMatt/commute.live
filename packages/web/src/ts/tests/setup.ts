import { vi } from "vitest";
import { fakeGoogleMaps } from "./fakes/googleMaps";

// the app loads the Maps API as a global script, so tests provide a global stand-in
vi.stubGlobal("google", { maps: fakeGoogleMaps });
