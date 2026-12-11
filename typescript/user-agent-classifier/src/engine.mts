/**
 * Parsed major, minor, and patch version triple.
 */
export type PatchVersion = readonly [
	major: number,
	minor: number,
	patch: number,
];

/**
 * Rendering engine and engine version parsed from a `User-Agent` string.
 */
export type Engine =
	| { readonly name: "blink"; readonly version: PatchVersion | null }
	| { readonly name: "gecko"; readonly version: PatchVersion | null }
	| { readonly name: "webkit"; readonly version: PatchVersion | null }
	| { readonly name: "ladybird"; readonly version: PatchVersion | null }
	| { readonly name: "servo"; readonly version: PatchVersion | null }
	| { readonly name: "trident"; readonly version: PatchVersion | null }
	| { readonly name: "edgehtml"; readonly version: PatchVersion | null }
	| { readonly name: "other" };

/**
 * Returns the `[major, minor, patch]` version for an {@link Engine}, or `null` when unavailable.
 */
export function engineVersion(engine: Engine): PatchVersion | null {
	return engine.name === "other" ? null : engine.version;
}
