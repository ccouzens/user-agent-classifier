import type { PatchVersion } from "./engine.mts";
import type { UaSlice } from "./input.mts";

/**
 * Browser name and version parsed from a `User-Agent` string.
 */
export interface Browser<T extends UaSlice = string> {
	readonly name: T;
	readonly version: PatchVersion | null;
}
