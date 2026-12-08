import type { Browser } from "./browser.mts";
import type { MinorVersion, PatchVersion } from "./engine.mts";
import { opsFor, type UaOps, type UaSlice } from "./input.mts";
import {
	parsePlatformSegment,
	type ReportedPlatform,
} from "./reported_platform.mts";

export interface CommentInfo<T extends UaSlice = string> {
	readonly is_mobile: boolean;
	readonly is_webview: boolean;
	readonly is_bot: boolean;
	readonly trident: number | undefined;
	readonly gecko_rv: number | undefined;
	readonly reported_platform: ReportedPlatform | undefined;
	readonly specific_browser: Browser<T> | undefined;
	readonly bot_browser: Browser<T> | undefined;
}

export interface CommentParsers<T extends UaSlice = string> {
	readonly parseVersion: (raw: T) => MinorVersion | undefined;
	readonly parseVersion3: (raw: T) => PatchVersion | undefined;
	readonly parseLeadingU16: (s: T) => number | undefined;
}

export function parseComment<T extends UaSlice = string>(
	comment: T,
	{ parseVersion, parseVersion3, parseLeadingU16 }: CommentParsers<T>,
	ops: UaOps<T> = opsFor(comment),
): CommentInfo<T> {
	let isMobile = false;
	let isWebview = false;
	let isBot = false;
	let trident: number | undefined;
	let geckoRv: number | undefined;
	let reportedPlatform: ReportedPlatform | undefined;
	let specificBrowser: Browser<T> | undefined;
	let botBrowser: Browser<T> | undefined;

	const rawSegments = ops.splitAscii(comment, 0x3b /* ';' */);
	const segments: T[] = new Array(rawSegments.length);
	for (let i = 0; i < rawSegments.length; i++) {
		const raw = rawSegments[i];
		if (raw !== undefined) {
			segments[i] = ops.trimWhitespace(raw);
		}
	}
	let firstSegment: T | undefined;

	for (let i = 0; i < segments.length; i++) {
		const segment = segments[i];
		if (segment === undefined) {
			break;
		}
		if (firstSegment === undefined) {
			firstSegment = segment;
		}

		if (ops.equalsAscii(segment, "Mobile")) {
			isMobile = true;
		} else if (ops.equalsAscii(segment, "wv")) {
			isWebview = true;
		} else if (
			ops.equalsAscii(segment, "K") &&
			reportedPlatform?.name === "Android" &&
			reportedPlatform.version !== null &&
			reportedPlatform.version[0] === 10 &&
			reportedPlatform.version[1] === 0 &&
			reportedPlatform.version[2] === 0
		) {
			reportedPlatform = { name: "Android", version: null };
		} else if (ops.equalsAscii(segment, "compatible")) {
			const next = segments[i + 1];
			if (next !== undefined) {
				const msieVer = ops.stripAsciiPrefix(next, "MSIE ");
				if (msieVer !== undefined) {
					specificBrowser = {
						name: ops.fromAsciiLiteral("MSIE"),
						version: parseVersion3(msieVer) ?? null,
					};
				} else if (ops.equalsAscii(next, "MSIE")) {
					specificBrowser = {
						name: ops.fromAsciiLiteral("MSIE"),
						version: null,
					};
				} else if (ops.equalsAscii(next, "ms-office")) {
				} else {
					isBot = true;
					const browser = parseCommentBrowser(next, parseVersion3, ops);
					if (
						browser !== undefined &&
						!ops.equalsAscii(browser.name, "Mozilla")
					) {
						botBrowser = browser;
					}
				}
			}
		} else {
			const outlookVer = ops.stripAsciiPrefix(segment, "Microsoft Outlook ");
			if (outlookVer !== undefined) {
				specificBrowser = {
					name: ops.fromAsciiLiteral("Microsoft Outlook"),
					version: parseVersion3(outlookVer) ?? null,
				};
				continue;
			}
			const msOfficeVer = ops.stripAsciiPrefix(segment, "MSOffice ");
			if (msOfficeVer !== undefined) {
				if (specificBrowser === undefined) {
					specificBrowser = {
						name: ops.fromAsciiLiteral("MSOffice"),
						version: parseVersion3(msOfficeVer) ?? null,
					};
				}
				continue;
			}
			const tridentVer = ops.stripAsciiPrefix(segment, "Trident/");
			if (tridentVer !== undefined) {
				const parsed = parseVersion(tridentVer);
				if (parsed !== undefined) {
					trident = parsed[0];
				}
				continue;
			}
			const geckoVer = ops.stripAsciiPrefix(segment, "rv:");
			if (geckoVer !== undefined) {
				const parsed = parseVersion(geckoVer);
				if (parsed !== undefined) {
					geckoRv = parsed[0];
				}
				continue;
			}
			if (
				ops.startsWithAscii(segment, "+http://") ||
				ops.startsWithAscii(segment, "+https://")
			) {
				isBot = true;
				if (
					botBrowser === undefined &&
					firstSegment !== undefined &&
					!ops.startsWithAscii(firstSegment, "+http://") &&
					!ops.startsWithAscii(firstSegment, "+https://") &&
					!ops.startsWithAscii(firstSegment, "http://") &&
					!ops.startsWithAscii(firstSegment, "https://")
				) {
					botBrowser = parseCommentBrowser(firstSegment, parseVersion3, ops);
				}
				continue;
			}
			const via = ops.stripAsciiPrefix(segment, "via ");
			if (via !== undefined) {
				isBot = true;
				const name = ops.lastWhitespaceWord(via);
				if (name !== undefined) {
					botBrowser = { name, version: null };
				}
				continue;
			}
			const atBrowser = parseCommentAtBrowser(segment, parseVersion3, ops);
			if (atBrowser !== undefined) {
				specificBrowser = atBrowser;
			} else {
				const platform = parsePlatformSegment(
					segment,
					reportedPlatform,
					parseLeadingU16,
					ops,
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
		gecko_rv: geckoRv,
		reported_platform: reportedPlatform,
		specific_browser: specificBrowser,
		bot_browser: botBrowser,
	};
}

function parseCommentBrowser<T extends UaSlice>(
	segment: T,
	parseVersion3: (raw: T) => PatchVersion | undefined,
	ops: UaOps<T>,
): Browser<T> | undefined {
	const token = ops.firstWhitespaceWord(segment);
	if (token === undefined) {
		return undefined;
	}
	const pair = ops.splitOnceAscii(token, 0x2f /* '/' */);
	if (pair === undefined) {
		return { name: token, version: null };
	}
	return { name: pair[0], version: parseVersion3(pair[1]) ?? null };
}

function parseCommentAtBrowser<T extends UaSlice>(
	segment: T,
	parseVersion3: (raw: T) => PatchVersion | undefined,
	ops: UaOps<T>,
): Browser<T> | undefined {
	const spacePair = ops.splitOnceAscii(segment, 0x20 /* ' ' */);
	if (spacePair === undefined) {
		return undefined;
	}
	const [name, rest] = spacePair;
	const atPair = ops.splitOnceAscii(rest, 0x40 /* '@' */);
	if (atPair === undefined) {
		return undefined;
	}
	const [tag, versionStr] = atPair;
	if (
		ops.length(name) === 0 ||
		ops.length(tag) === 0 ||
		ops.containsWhitespace(versionStr)
	) {
		return undefined;
	}
	const version = parseVersion3(versionStr);
	if (version === undefined) {
		return undefined;
	}
	return { name, version };
}
