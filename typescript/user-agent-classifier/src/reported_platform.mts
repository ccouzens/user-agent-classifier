import type { PatchVersion } from "./engine.mts";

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

export function parsePlatformSegment(
	segment: string,
	current: ReportedPlatform | undefined,
	parseLeadingU16: (s: string) => number | undefined,
): ReportedPlatform | undefined {
	const words = splitWhitespace(segment);
	for (let i = 0; i < words.length; i++) {
		const word = words[i];
		if (word === undefined) {
			break;
		}
		if (
			word === "Android" &&
			(current === undefined || current.name === "Linux")
		) {
			const next = words[i + 1];
			const version =
				next !== undefined
					? (parsePlatformVersion(next, parseLeadingU16) ?? null)
					: null;
			return { name: "Android", version };
		}
		if (
			word === "CrOS" &&
			(current === undefined || current.name === "Linux")
		) {
			const verWord = words[i + 2];
			const parsed =
				verWord !== undefined
					? parsePlatformVersion(verWord, parseLeadingU16)
					: undefined;
			const version =
				parsed !== undefined &&
				!(parsed[0] === 14541 && parsed[1] === 0 && parsed[2] === 0)
					? parsed
					: null;
			return { name: "CrOS", version };
		}
		if (
			word === "iPhone" &&
			(current === undefined ||
				current.name === "Linux" ||
				(current.name === "iPhone" && current.version === null))
		) {
			let version: PatchVersion | null = null;
			if (words[i + 1] === "OS") {
				const verWord = words[i + 2];
				if (verWord !== undefined) {
					version = parsePlatformVersion(verWord, parseLeadingU16) ?? null;
				}
			}
			return { name: "iPhone", version };
		}
		if (
			word === "iPad" &&
			(current === undefined ||
				current.name === "Linux" ||
				(current.name === "iPad" && current.version === null))
		) {
			let version: PatchVersion | null = null;
			if (words[i + 1] === "OS") {
				const verWord = words[i + 2];
				if (verWord !== undefined) {
					version = parsePlatformVersion(verWord, parseLeadingU16) ?? null;
				}
			}
			return { name: "iPad", version };
		}
		if (
			word === "CPU" &&
			current?.name === "iPad" &&
			current.version === null
		) {
			if (words[i + 1] === "OS") {
				const verWord = words[i + 2];
				const version =
					verWord !== undefined
						? parsePlatformVersion(verWord, parseLeadingU16)
						: undefined;
				if (version !== undefined) {
					return { name: "iPad", version };
				}
			}
		}
		if (
			word === "Mac" &&
			current?.name === "Macintosh" &&
			current.version === null
		) {
			if (words[i + 1] === "OS" && words[i + 2] === "X") {
				const verWord = words[i + 3];
				const parsed =
					verWord !== undefined
						? parsePlatformVersion(verWord, parseLeadingU16)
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
			word === "Windows" &&
			(current === undefined || current.name === "Linux")
		) {
			let version: PatchVersion | null = null;
			if (words[i + 1] === "NT") {
				const verWord = words[i + 2];
				const parsed =
					verWord !== undefined
						? parsePlatformVersion(verWord, parseLeadingU16)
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
			word === "Macintosh" &&
			(current === undefined || current.name === "Linux")
		) {
			return { name: "Macintosh", version: null };
		}
		if (word === "Linux" && current === undefined) {
			return { name: "Linux" };
		}
		if (word === "PlayStation" && current === undefined) {
			const next = words[i + 1];
			if (next?.startsWith("4/")) {
				return {
					name: "PlayStation4",
					version: parsePlatformVersion(next.slice(2), parseLeadingU16) ?? null,
				};
			}
			if (next?.startsWith("5/")) {
				return {
					name: "PlayStation5",
					version: parsePlatformVersion(next.slice(2), parseLeadingU16) ?? null,
				};
			}
		}
		if (
			word === "Xbox" &&
			(current === undefined || current.name === "Windows") &&
			words[i + 1] === "One"
		) {
			return { name: "XboxOne" };
		}
		if (
			word === "Tizen" &&
			(current === undefined || current.name === "Linux")
		) {
			const next = words[i + 1];
			return {
				name: "Tizen",
				version:
					next !== undefined
						? (parsePlatformVersion(next, parseLeadingU16) ?? null)
						: null,
			};
		}
		if (
			word === "Web0S" &&
			(current === undefined || current.name === "Linux")
		) {
			return { name: "WebOS" };
		}
	}
	return undefined;
}

function parsePlatformVersion(
	version: string,
	parseLeadingU16: (s: string) => number | undefined,
): PatchVersion | undefined {
	const parts = splitDotOrUnderscore(version);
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

function splitDotOrUnderscore(s: string): string[] {
	const parts: string[] = [];
	let start = 0;
	for (let i = 0; i < s.length; i++) {
		const code = s.charCodeAt(i);
		if (code === 0x2e /* '.' */ || code === 0x5f /* '_' */) {
			parts.push(s.slice(start, i));
			start = i + 1;
		}
	}
	parts.push(s.slice(start));
	return parts;
}

function isWhitespaceCode(code: number): boolean {
	return (
		code === 0x20 ||
		code === 0x09 ||
		code === 0x0a ||
		code === 0x0d ||
		code === 0x0b ||
		code === 0x0c
	);
}

function splitWhitespace(s: string): string[] {
	const words: string[] = [];
	let start = -1;
	for (let i = 0; i < s.length; i++) {
		if (isWhitespaceCode(s.charCodeAt(i))) {
			if (start !== -1) {
				words.push(s.slice(start, i));
				start = -1;
			}
		} else if (start === -1) {
			start = i;
		}
	}
	if (start !== -1) {
		words.push(s.slice(start));
	}
	return words;
}
