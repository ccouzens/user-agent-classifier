import type { PatchVersion } from "./engine.mts";

/**
 * Bounded platform classification as reported in the `User-Agent` string.
 */
export interface Platform {
	readonly name:
		| "Android"
		| "CrOS"
		| "iPad"
		| "iPhone"
		| "Linux"
		| "Macintosh"
		| "Windows"
		| "PlayStation4"
		| "PlayStation5"
		| "XboxOne"
		| "Tizen"
		| "WebOS";
	readonly version: PatchVersion | null;
	/**
	 * `true` when `version` is a frozen or reduced placeholder that browsers no
	 * longer update to reflect the actual OS version (for example `Android 10; K`,
	 * `Mac OS X 10_15_7` / `10.15`, `Windows NT 10.0`, or `CrOS ... 14541.0.0`).
	 */
	readonly is_version_frozen: boolean;
}

export function parsePlatformSegment(
	segment: string,
	current: Platform | undefined,
	parseLeadingU16: (s: string) => number | undefined,
): Platform | undefined {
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
			return { name: "Android", version, is_version_frozen: false };
		}
		if (
			word === "CrOS" &&
			(current === undefined || current.name === "Linux")
		) {
			const verWord = words[i + 2];
			const version =
				verWord !== undefined
					? (parsePlatformVersion(verWord, parseLeadingU16) ?? null)
					: null;
			const is_version_frozen =
				version !== null &&
				version[0] === 14541 &&
				version[1] === 0 &&
				version[2] === 0;
			return { name: "CrOS", version, is_version_frozen };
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
			return { name: "iPhone", version, is_version_frozen: false };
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
			return { name: "iPad", version, is_version_frozen: false };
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
					return { name: "iPad", version, is_version_frozen: false };
				}
			}
		}
		if (
			word === "iOS" &&
			(current?.name === "iPhone" || current?.name === "iPad") &&
			current.version === null
		) {
			const verWord = words[i + 1];
			const version =
				verWord !== undefined
					? parsePlatformVersion(verWord, parseLeadingU16)
					: undefined;
			if (version !== undefined) {
				return { name: current.name, version, is_version_frozen: false };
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
				if (parsed !== undefined) {
					const is_version_frozen =
						parsed[0] === 10 &&
						parsed[1] === 15 &&
						(parsed[2] === 7 || parsed[2] === 0);
					return { name: "Macintosh", version: parsed, is_version_frozen };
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
				if (parsed !== undefined) {
					version = parsed;
				}
			}
			const is_version_frozen =
				version !== null &&
				version[0] === 10 &&
				version[1] === 0 &&
				version[2] === 0;
			return { name: "Windows", version, is_version_frozen };
		}
		if (
			word === "Macintosh" &&
			(current === undefined || current.name === "Linux")
		) {
			return { name: "Macintosh", version: null, is_version_frozen: false };
		}
		if (word === "Linux" && current === undefined) {
			return { name: "Linux", version: null, is_version_frozen: false };
		}
		if (word === "PlayStation" && current === undefined) {
			const next = words[i + 1];
			if (next?.startsWith("4/")) {
				return {
					name: "PlayStation4",
					version: parsePlatformVersion(next.slice(2), parseLeadingU16) ?? null,
					is_version_frozen: false,
				};
			}
			if (next?.startsWith("5/")) {
				return {
					name: "PlayStation5",
					version: parsePlatformVersion(next.slice(2), parseLeadingU16) ?? null,
					is_version_frozen: false,
				};
			}
		}
		if (
			word === "Xbox" &&
			(current === undefined || current.name === "Windows") &&
			words[i + 1] === "One"
		) {
			return { name: "XboxOne", version: null, is_version_frozen: false };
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
				is_version_frozen: false,
			};
		}
		if (
			word === "Web0S" &&
			(current === undefined || current.name === "Linux")
		) {
			return { name: "WebOS", version: null, is_version_frozen: false };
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
