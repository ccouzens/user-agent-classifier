import type { PatchVersion } from "./engine.mts";
import { opsFor, type UaOps, type UaSlice } from "./input.mts";

/**
 * Bounded platform classification as reported in the `User-Agent` string.
 */
export type ReportedPlatform =
	| { readonly name: "Android"; readonly version: PatchVersion | null }
	| { readonly name: "CrOS"; readonly version: PatchVersion | null }
	| { readonly name: "iPad"; readonly version: PatchVersion | null }
	| { readonly name: "iPhone"; readonly version: PatchVersion | null }
	| { readonly name: "Linux" }
	| { readonly name: "Macintosh"; readonly version: PatchVersion | null }
	| { readonly name: "Windows"; readonly version: PatchVersion | null }
	| { readonly name: "PlayStation4"; readonly version: PatchVersion | null }
	| { readonly name: "PlayStation5"; readonly version: PatchVersion | null }
	| { readonly name: "XboxOne" }
	| { readonly name: "Tizen"; readonly version: PatchVersion | null }
	| { readonly name: "WebOS" }
	| { readonly name: "Other" };

/**
 * Returns the `[major, minor, patch]` version for a {@link ReportedPlatform}, or `null` when unavailable.
 */
export function reportedPlatformVersion(
	platform: ReportedPlatform,
): PatchVersion | null {
	switch (platform.name) {
		case "Android":
		case "CrOS":
		case "iPad":
		case "iPhone":
		case "Macintosh":
		case "Windows":
		case "PlayStation4":
		case "PlayStation5":
		case "Tizen":
			return platform.version;
		case "Linux":
		case "XboxOne":
		case "WebOS":
		case "Other":
			return null;
	}
}

export function parsePlatformSegment<T extends UaSlice = string>(
	segment: T,
	current: ReportedPlatform | undefined,
	parseLeadingU16: (s: T) => number | undefined,
	ops: UaOps<T> = opsFor(segment),
): ReportedPlatform | undefined {
	const words = ops.splitWhitespace(segment);
	for (let i = 0; i < words.length; i++) {
		const word = words[i];
		if (word === undefined) {
			break;
		}
		if (
			ops.equalsAscii(word, "Android") &&
			(current === undefined || current.name === "Linux")
		) {
			const next = words[i + 1];
			const version =
				next !== undefined
					? (parsePlatformVersion(next, parseLeadingU16, ops) ?? null)
					: null;
			return { name: "Android", version };
		}
		if (
			ops.equalsAscii(word, "CrOS") &&
			(current === undefined || current.name === "Linux")
		) {
			const verWord = words[i + 2];
			const parsed =
				verWord !== undefined
					? parsePlatformVersion(verWord, parseLeadingU16, ops)
					: undefined;
			const version =
				parsed !== undefined &&
				!(parsed[0] === 14541 && parsed[1] === 0 && parsed[2] === 0)
					? parsed
					: null;
			return { name: "CrOS", version };
		}
		if (
			ops.equalsAscii(word, "iPhone") &&
			(current === undefined ||
				current.name === "Linux" ||
				(current.name === "iPhone" && current.version === null))
		) {
			let version: PatchVersion | null = null;
			const next = words[i + 1];
			if (next !== undefined && ops.equalsAscii(next, "OS")) {
				const verWord = words[i + 2];
				if (verWord !== undefined) {
					version =
						parsePlatformVersion(verWord, parseLeadingU16, ops) ?? null;
				}
			}
			return { name: "iPhone", version };
		}
		if (
			ops.equalsAscii(word, "iPad") &&
			(current === undefined ||
				current.name === "Linux" ||
				(current.name === "iPad" && current.version === null))
		) {
			let version: PatchVersion | null = null;
			const next = words[i + 1];
			if (next !== undefined && ops.equalsAscii(next, "OS")) {
				const verWord = words[i + 2];
				if (verWord !== undefined) {
					version =
						parsePlatformVersion(verWord, parseLeadingU16, ops) ?? null;
				}
			}
			return { name: "iPad", version };
		}
		if (
			ops.equalsAscii(word, "CPU") &&
			current?.name === "iPad" &&
			current.version === null
		) {
			const next = words[i + 1];
			if (next !== undefined && ops.equalsAscii(next, "OS")) {
				const verWord = words[i + 2];
				const version =
					verWord !== undefined
						? parsePlatformVersion(verWord, parseLeadingU16, ops)
						: undefined;
				if (version !== undefined) {
					return { name: "iPad", version };
				}
			}
		}
		if (
			ops.equalsAscii(word, "Mac") &&
			current?.name === "Macintosh" &&
			current.version === null
		) {
			const next1 = words[i + 1];
			const next2 = words[i + 2];
			if (
				next1 !== undefined &&
				next2 !== undefined &&
				ops.equalsAscii(next1, "OS") &&
				ops.equalsAscii(next2, "X")
			) {
				const verWord = words[i + 3];
				const parsed =
					verWord !== undefined
						? parsePlatformVersion(verWord, parseLeadingU16, ops)
						: undefined;
				if (
					parsed !== undefined &&
					!(parsed[0] === 10 && parsed[1] === 15 && parsed[2] === 7) &&
					!(parsed[0] === 10 && parsed[1] === 15 && parsed[2] === 0)
				) {
					return { name: "Macintosh", version: parsed };
				}
			}
		}
		if (
			ops.equalsAscii(word, "Windows") &&
			(current === undefined || current.name === "Linux")
		) {
			let version: PatchVersion | null = null;
			const next = words[i + 1];
			if (next !== undefined && ops.equalsAscii(next, "NT")) {
				const verWord = words[i + 2];
				const parsed =
					verWord !== undefined
						? parsePlatformVersion(verWord, parseLeadingU16, ops)
						: undefined;
				if (
					parsed !== undefined &&
					!(parsed[0] === 10 && parsed[1] === 0 && parsed[2] === 0)
				) {
					version = parsed;
				}
			}
			return { name: "Windows", version };
		}
		if (
			ops.equalsAscii(word, "Macintosh") &&
			(current === undefined || current.name === "Linux")
		) {
			return { name: "Macintosh", version: null };
		}
		if (ops.equalsAscii(word, "Linux") && current === undefined) {
			return { name: "Linux" };
		}
		if (ops.equalsAscii(word, "PlayStation") && current === undefined) {
			const next = words[i + 1];
			if (next !== undefined) {
				const ps4 = ops.stripAsciiPrefix(next, "4/");
				if (ps4 !== undefined) {
					return {
						name: "PlayStation4",
						version: parsePlatformVersion(ps4, parseLeadingU16, ops) ?? null,
					};
				}
				const ps5 = ops.stripAsciiPrefix(next, "5/");
				if (ps5 !== undefined) {
					return {
						name: "PlayStation5",
						version: parsePlatformVersion(ps5, parseLeadingU16, ops) ?? null,
					};
				}
			}
		}
		if (
			ops.equalsAscii(word, "Xbox") &&
			(current === undefined || current.name === "Windows")
		) {
			const next = words[i + 1];
			if (next !== undefined && ops.equalsAscii(next, "One")) {
				return { name: "XboxOne" };
			}
		}
		if (
			ops.equalsAscii(word, "Tizen") &&
			(current === undefined || current.name === "Linux")
		) {
			const next = words[i + 1];
			return {
				name: "Tizen",
				version:
					next !== undefined
						? (parsePlatformVersion(next, parseLeadingU16, ops) ?? null)
						: null,
			};
		}
		if (
			ops.equalsAscii(word, "Web0S") &&
			(current === undefined || current.name === "Linux")
		) {
			return { name: "WebOS" };
		}
	}
	return undefined;
}

function parsePlatformVersion<T extends UaSlice>(
	version: T,
	parseLeadingU16: (s: T) => number | undefined,
	ops: UaOps<T>,
): PatchVersion | undefined {
	const parts = splitDotOrUnderscore(version, ops);
	const first = parts[0];
	if (first === undefined) {
		return undefined;
	}
	const major = parseLeadingU16(first);
	if (major === undefined) {
		return undefined;
	}
	const second = parts[1];
	const minor = second !== undefined ? (parseLeadingU16(second) ?? 0) : 0;
	const third = parts[2];
	const patch = third !== undefined ? (parseLeadingU16(third) ?? 0) : 0;
	return [major, minor, patch];
}

function splitDotOrUnderscore<T extends UaSlice>(s: T, ops: UaOps<T>): T[] {
	const parts: T[] = [];
	let start = 0;
	const len = ops.length(s);
	for (let i = 0; i < len; i++) {
		const code = ops.byteAt(s, i);
		if (code === 0x2e /* '.' */ || code === 0x5f /* '_' */) {
			parts.push(ops.slice(s, start, i));
			start = i + 1;
		}
	}
	parts.push(ops.slice(s, start));
	return parts;
}
