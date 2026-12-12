import {
	type Browser,
	type BrowserCandidate,
	BrowserPrecedence,
	setBrowserCandidate,
	setBrowserCandidateIfHigher,
} from "./browser.mts";
import type { PatchVersion } from "./engine.mts";
import { type Platform, parsePlatformSegment } from "./platform.mts";

export interface CommentInfo {
	readonly is_mobile: boolean;
	readonly is_webview: boolean;
	readonly is_bot: boolean;
	readonly trident: PatchVersion | undefined;
	readonly rv: PatchVersion | undefined;
	readonly platform: Platform | undefined;
	readonly browser: BrowserCandidate | undefined;
}

export interface CommentParsers {
	readonly parseVersion: (raw: string) => PatchVersion | undefined;
	readonly parseLeadingU16: (s: string) => number | undefined;
}

export function parseComment(
	comment: string,
	{ parseVersion, parseLeadingU16 }: CommentParsers,
): CommentInfo {
	let isMobile = false;
	let isWebview = false;
	let isBot = false;
	let trident: PatchVersion | undefined;
	let rv: PatchVersion | undefined;
	let platform: Platform | undefined;
	let browser: BrowserCandidate | undefined;

	const segments = comment.split(";").map((s) => s.trim());
	let firstSegment: string | undefined;

	for (let i = 0; i < segments.length; i++) {
		const segment = segments[i];
		if (segment === undefined) {
			break;
		}
		if (firstSegment === undefined) {
			firstSegment = segment;
		}

		if (segment === "Mobile") {
			isMobile = true;
		} else if (segment === "wv") {
			isWebview = true;
		} else if (segment === "SteamChatURLLookup") {
			isBot = true;
			browser = setBrowserCandidate(
				browser,
				{ name: segment, version: null },
				BrowserPrecedence.Bot,
			);
		} else if (segment.startsWith("Valve Steam ")) {
			const slashIdx = segment.indexOf("/");
			let name = slashIdx === -1 ? segment : segment.slice(0, slashIdx);
			const bracketIdx = name.indexOf("[");
			if (bracketIdx !== -1) {
				name = name.slice(0, bracketIdx).trim();
			}
			browser = setBrowserCandidate(
				browser,
				{ name, version: null },
				BrowserPrecedence.Specific,
			);
		} else if (
			segment === "K" &&
			platform?.name === "Android" &&
			platform.version !== null &&
			platform.version[0] === 10 &&
			platform.version[1] === 0 &&
			platform.version[2] === 0
		) {
			platform = { name: "Android", version: null };
		} else if (segment === "compatible") {
			const next = segments[i + 1];
			if (next !== undefined) {
				if (next.startsWith("MSIE ")) {
					browser = setBrowserCandidate(
						browser,
						{
							name: "MSIE",
							version: parseVersion(next.slice(5)) ?? null,
						},
						BrowserPrecedence.Specific,
					);
				} else if (next === "MSIE") {
					browser = setBrowserCandidate(
						browser,
						{ name: "MSIE", version: null },
						BrowserPrecedence.Specific,
					);
				} else if (next === "ms-office") {
				} else {
					isBot = true;
					const parsed = parseCommentBrowser(next, parseVersion);
					if (parsed !== undefined && parsed.name !== "Mozilla") {
						browser = setBrowserCandidate(
							browser,
							parsed,
							BrowserPrecedence.Bot,
						);
					}
				}
			}
		} else if (
			segment.startsWith("Microsoft Outlook ") ||
			segment.startsWith("Microsoft Excel ") ||
			segment.startsWith("Microsoft Word ") ||
			segment.startsWith("Microsoft PowerPoint ")
		) {
			const spaceIdx = segment.indexOf(" ", 10);
			browser = setBrowserCandidate(
				browser,
				{
					name: segment.slice(0, spaceIdx),
					version: parseVersion(segment.slice(spaceIdx + 1)) ?? null,
				},
				BrowserPrecedence.Specific,
			);
		} else if (segment.startsWith("MSOffice ")) {
			browser = setBrowserCandidate(
				browser,
				{
					name: "MSOffice",
					version: parseVersion(segment.slice(9)) ?? null,
				},
				BrowserPrecedence.Fallback,
			);
		} else if (segment.startsWith("Trident/")) {
			const parsed = parseVersion(segment.slice(8));
			if (parsed !== undefined) {
				trident = parsed;
			}
		} else if (segment.startsWith("rv:")) {
			const parsed = parseVersion(segment.slice(3));
			if (parsed !== undefined) {
				rv = parsed;
			}
		} else if (
			segment.startsWith("+http://") ||
			segment.startsWith("+https://")
		) {
			isBot = true;
			if (
				firstSegment !== undefined &&
				!firstSegment.startsWith("+http://") &&
				!firstSegment.startsWith("+https://") &&
				!firstSegment.startsWith("http://") &&
				!firstSegment.startsWith("https://")
			) {
				const parsed = parseCommentBrowser(firstSegment, parseVersion);
				if (parsed !== undefined) {
					browser = setBrowserCandidateIfHigher(
						browser,
						parsed,
						BrowserPrecedence.Bot,
					);
				}
			}
		} else if (segment.startsWith("via ")) {
			isBot = true;
			const name = lastWhitespaceWord(segment.slice(4));
			if (name !== undefined) {
				browser = setBrowserCandidate(
					browser,
					{ name, version: null },
					BrowserPrecedence.Bot,
				);
			}
		} else {
			const atBrowser = parseCommentAtBrowser(segment, parseVersion);
			if (atBrowser !== undefined) {
				browser = setBrowserCandidate(
					browser,
					atBrowser,
					BrowserPrecedence.Specific,
				);
			} else {
				const parsedPlatform = parsePlatformSegment(
					segment,
					platform,
					parseLeadingU16,
				);
				if (parsedPlatform !== undefined) {
					platform = parsedPlatform;
				}
			}
		}
	}

	return {
		is_mobile: isMobile,
		is_webview: isWebview,
		is_bot: isBot,
		trident,
		rv: rv,
		platform: platform,
		browser,
	};
}

function parseCommentBrowser(
	segment: string,
	parseVersion: (raw: string) => PatchVersion | undefined,
): Browser | undefined {
	const token = firstWhitespaceWord(segment);
	if (token === undefined) {
		return undefined;
	}
	const pair = splitOnce(token, "/");
	if (pair === undefined) {
		return { name: token, version: null };
	}
	return { name: pair[0], version: parseVersion(pair[1]) ?? null };
}

function parseCommentAtBrowser(
	segment: string,
	parseVersion: (raw: string) => PatchVersion | undefined,
): Browser | undefined {
	const spacePair = splitOnce(segment, " ");
	if (spacePair === undefined) {
		return undefined;
	}
	const [name, rest] = spacePair;
	const atPair = splitOnce(rest, "@");
	if (atPair === undefined) {
		return undefined;
	}
	const [tag, versionStr] = atPair;
	if (name.length === 0 || tag.length === 0 || hasWhitespace(versionStr)) {
		return undefined;
	}
	const version = parseVersion(versionStr);
	if (version === undefined) {
		return undefined;
	}
	return { name, version };
}

function splitOnce(s: string, sep: string): [string, string] | undefined {
	const idx = s.indexOf(sep);
	if (idx === -1) {
		return undefined;
	}
	return [s.slice(0, idx), s.slice(idx + sep.length)];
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

function hasWhitespace(s: string): boolean {
	for (let i = 0; i < s.length; i++) {
		if (isWhitespaceCode(s.charCodeAt(i))) {
			return true;
		}
	}
	return false;
}

function firstWhitespaceWord(s: string): string | undefined {
	let start = -1;
	for (let i = 0; i < s.length; i++) {
		if (isWhitespaceCode(s.charCodeAt(i))) {
			if (start !== -1) {
				return s.slice(start, i);
			}
		} else if (start === -1) {
			start = i;
		}
	}
	return start === -1 ? undefined : s.slice(start);
}

function lastWhitespaceWord(s: string): string | undefined {
	let end = -1;
	for (let i = s.length - 1; i >= 0; i--) {
		if (isWhitespaceCode(s.charCodeAt(i))) {
			if (end !== -1) {
				return s.slice(i + 1, end);
			}
		} else if (end === -1) {
			end = i + 1;
		}
	}
	return end === -1 ? undefined : s.slice(0, end);
}
