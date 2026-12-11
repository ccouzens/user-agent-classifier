import type { Browser } from "./browser.mts";
import type { MinorVersion, PatchVersion } from "./engine.mts";
import {
	parsePlatformSegment,
	type ReportedPlatform,
} from "./reported_platform.mts";

export interface CommentInfo {
	readonly is_mobile: boolean;
	readonly is_webview: boolean;
	readonly is_bot: boolean;
	readonly trident: number | undefined;
	readonly rv: number | undefined;
	readonly reported_platform: ReportedPlatform | undefined;
	readonly specific_browser: Browser | undefined;
	readonly bot_browser: Browser | undefined;
}

export interface CommentParsers {
	readonly parseVersion: (raw: string) => MinorVersion | undefined;
	readonly parseVersion3: (raw: string) => PatchVersion | undefined;
	readonly parseLeadingU16: (s: string) => number | undefined;
}

export function parseComment(
	comment: string,
	{ parseVersion, parseVersion3, parseLeadingU16 }: CommentParsers,
): CommentInfo {
	let isMobile = false;
	let isWebview = false;
	let isBot = false;
	let trident: number | undefined;
	let rv: number | undefined;
	let reportedPlatform: ReportedPlatform | undefined;
	let specificBrowser: Browser | undefined;
	let botBrowser: Browser | undefined;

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
			botBrowser = { name: segment, version: null };
		} else if (segment.startsWith("Valve Steam ")) {
			const slashIdx = segment.indexOf("/");
			let name = slashIdx === -1 ? segment : segment.slice(0, slashIdx);
			const bracketIdx = name.indexOf("[");
			if (bracketIdx !== -1) {
				name = name.slice(0, bracketIdx).trim();
			}
			specificBrowser = { name, version: null };
		} else if (
			segment === "K" &&
			reportedPlatform?.name === "Android" &&
			reportedPlatform.version !== null &&
			reportedPlatform.version[0] === 10 &&
			reportedPlatform.version[1] === 0 &&
			reportedPlatform.version[2] === 0
		) {
			reportedPlatform = { name: "Android", version: null };
		} else if (segment === "compatible") {
			const next = segments[i + 1];
			if (next !== undefined) {
				if (next.startsWith("MSIE ")) {
					specificBrowser = {
						name: "MSIE",
						version: parseVersion3(next.slice(5)) ?? null,
					};
				} else if (next === "MSIE") {
					specificBrowser = {
						name: "MSIE",
						version: null,
					};
				} else if (next === "ms-office") {
				} else {
					isBot = true;
					const browser = parseCommentBrowser(next, parseVersion3);
					if (browser !== undefined && browser.name !== "Mozilla") {
						botBrowser = browser;
					}
				}
			}
		} else if (segment.startsWith("Microsoft Outlook ")) {
			specificBrowser = {
				name: "Microsoft Outlook",
				version: parseVersion3(segment.slice(18)) ?? null,
			};
		} else if (segment.startsWith("MSOffice ")) {
			if (specificBrowser === undefined) {
				specificBrowser = {
					name: "MSOffice",
					version: parseVersion3(segment.slice(9)) ?? null,
				};
			}
		} else if (segment.startsWith("Trident/")) {
			const parsed = parseVersion(segment.slice(8));
			if (parsed !== undefined) {
				trident = parsed[0];
			}
		} else if (segment.startsWith("rv:")) {
			const parsed = parseVersion(segment.slice(3));
			if (parsed !== undefined) {
				rv = parsed[0];
			}
		} else if (
			segment.startsWith("+http://") ||
			segment.startsWith("+https://")
		) {
			isBot = true;
			if (
				botBrowser === undefined &&
				firstSegment !== undefined &&
				!firstSegment.startsWith("+http://") &&
				!firstSegment.startsWith("+https://") &&
				!firstSegment.startsWith("http://") &&
				!firstSegment.startsWith("https://")
			) {
				botBrowser = parseCommentBrowser(firstSegment, parseVersion3);
			}
		} else if (segment.startsWith("via ")) {
			isBot = true;
			const name = lastWhitespaceWord(segment.slice(4));
			if (name !== undefined) {
				botBrowser = { name, version: null };
			}
		} else {
			const atBrowser = parseCommentAtBrowser(segment, parseVersion3);
			if (atBrowser !== undefined) {
				specificBrowser = atBrowser;
			} else {
				const platform = parsePlatformSegment(
					segment,
					reportedPlatform,
					parseLeadingU16,
				);
				if (platform !== undefined) {
					reportedPlatform = platform;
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
		reported_platform: reportedPlatform,
		specific_browser: specificBrowser,
		bot_browser: botBrowser,
	};
}

function parseCommentBrowser(
	segment: string,
	parseVersion3: (raw: string) => PatchVersion | undefined,
): Browser | undefined {
	const token = firstWhitespaceWord(segment);
	if (token === undefined) {
		return undefined;
	}
	const pair = splitOnce(token, "/");
	if (pair === undefined) {
		return { name: token, version: null };
	}
	return { name: pair[0], version: parseVersion3(pair[1]) ?? null };
}

function parseCommentAtBrowser(
	segment: string,
	parseVersion3: (raw: string) => PatchVersion | undefined,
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
	const version = parseVersion3(versionStr);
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
