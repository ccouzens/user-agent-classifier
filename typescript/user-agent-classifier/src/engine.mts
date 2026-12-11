/**
 * Parsed major, minor, and patch version triple.
 */
export type PatchVersion = readonly [
	major: number,
	minor: number,
	patch: number,
];

/**
 * Rendering engine name parsed from a `User-Agent` string.
 */
export type EngineName =
	| "blink"
	| "gecko"
	| "webkit"
	| "ladybird"
	| "servo"
	| "trident"
	| "edgehtml";

/**
 * Rendering engine and engine version parsed from a `User-Agent` string.
 */
export interface Engine {
	readonly name: EngineName;
	readonly version: PatchVersion | null;
}
