import type { Browser } from "./browser.mts";
import type { Classification } from "./classification.mts";
import { parseComment } from "./comment.mts";
import type { Engine, MinorVersion, PatchVersion } from "./engine.mts";
import { opsFor, type UaOps, type UaSlice } from "./input.mts";
import type { ReportedPlatform } from "./reported_platform.mts";
import { Tokenizer } from "./tokenizer.mts";

/**
 * Parses a `User-Agent` header string or `Uint8Array` in a single pass without
 * regular expressions, returning a {@link Classification}.
 *
 * Note that `browser.name` is unbounded; do not use it directly as a
 * high-cardinality metric label without an allowlist or cap.
 */
export function parse<T extends UaSlice>(ua: T): Classification<T> {
	const ops = opsFor(ua);
	let reportedPlatform: ReportedPlatform = { name: "Other" };
	let isMobile = false;
	let isBot = false;
	let sawWv = false;

	let firefox: PatchVersion | undefined;
	let chrome: PatchVersion | undefined;
	let ladybird: PatchVersion | null | undefined;
	let servo: PatchVersion | null | undefined;
	let edgeHtml: number | undefined;
	let trident: number | undefined;
	let geckoRv: number | undefined;
	let hasGecko = false;
	let version: MinorVersion | undefined;
	let hasSafari = false;
	let hasAppleWebKit = false;
	let specificBrowser: Browser<T> | undefined;
	let botBrowser: Browser<T> | undefined;
	let sawFacebookexternalhit = false;
	let sawFacebot = false;
	let sawTwitterbot = false;

	const commentParsers = {
		parseVersion: (raw: T) => parseVersion(raw, ops),
		parseVersion3: (raw: T) => parseVersion3(raw, ops),
		parseLeadingU16,
	};

	const tokens = new Tokenizer(ua, ops);
	for (let token = tokens.next(); token !== undefined; token = tokens.next()) {
		switch (token.kind) {
			case "round_brackets": {
				const info = parseComment(token.content, commentParsers, ops);
				isMobile ||= info.is_mobile;
				sawWv ||= info.is_webview;
				isBot ||= info.is_bot;
				if (info.trident !== undefined) {
					trident = info.trident;
				}
				if (info.gecko_rv !== undefined) {
					geckoRv = info.gecko_rv;
				}
				if (
					info.reported_platform !== undefined &&
					(reportedPlatform.name === "Other" ||
						reportedPlatform.name === "Linux")
				) {
					reportedPlatform = info.reported_platform;
				}
				if (info.specific_browser !== undefined) {
					specificBrowser = info.specific_browser;
				}
				if (info.bot_browser !== undefined) {
					botBrowser = info.bot_browser;
				}
				break;
			}
			case "name_sep_number": {
				const { name, number } = token;
				if (
					ops.equalsAscii(name, "Mozilla") ||
					ops.equalsAscii(name, "FBNV") ||
					ops.equalsAscii(name, "NW") ||
					ops.equalsAscii(name, "NV") ||
					ops.equalsAscii(name, "Electron") ||
					ops.equalsAscii(name, "CFNetwork") ||
					ops.equalsAscii(name, "Darwin") ||
					ops.equalsAscii(name, "WebView")
				) {
					break;
				}
				if (ops.equalsAscii(name, "Gecko")) {
					hasGecko = true;
				} else if (ops.equalsAscii(name, "AppleWebKit")) {
					hasAppleWebKit = true;
				} else if (ops.equalsAscii(name, "Mobile")) {
					isMobile = true;
				} else if (ops.equalsAscii(name, "Version")) {
					version = parseVersion(number, ops);
				} else if (ops.equalsAscii(name, "Safari")) {
					hasSafari = true;
				} else if (ops.equalsAscii(name, "Chrome")) {
					chrome = parseVersion3(number, ops);
				} else if (ops.equalsAscii(name, "HeadlessChrome")) {
					const parsed = parseVersion3(number, ops);
					isBot = true;
					chrome = parsed;
					specificBrowser = { name, version: parsed ?? null };
				} else if (ops.equalsAscii(name, "Firefox")) {
					firefox = parseVersion3(number, ops);
				} else if (ops.equalsAscii(name, "Ladybird")) {
					const parsed = parseVersion3(number, ops) ?? null;
					ladybird = parsed;
					specificBrowser = {
						name,
						version: parsed,
					};
				} else if (ops.equalsAscii(name, "Servo")) {
					const parsed = parseVersion3(number, ops) ?? null;
					servo = parsed;
					specificBrowser = {
						name,
						version: parsed,
					};
				} else if (ops.equalsAscii(name, "Edge")) {
					const parsed = parseVersion3(number, ops) ?? null;
					edgeHtml =
						parsed !== null && parsed[0] <= 18 ? parsed[0] : undefined;
					specificBrowser = {
						name,
						version: parsed,
					};
				} else {
					const parsed = parseVersion3(number, ops) ?? null;
					if (ops.equalsAscii(name, "GoogleMessages")) {
						botBrowser = {
							name,
							version: parsed,
						};
					} else if (ops.equalsAscii(name, "facebookexternalhit")) {
						sawFacebookexternalhit = true;
					} else if (ops.equalsAscii(name, "Twitterbot")) {
						sawTwitterbot = true;
					}
					if (isBotName(name, ops)) {
						isBot = true;
					}
					if (
						!(
							ops.equalsAscii(name, "OculusBrowser") &&
							specificBrowser !== undefined &&
							ops.equalsAscii(specificBrowser.name, "PicoBrowser")
						)
					) {
						specificBrowser = {
							name,
							version: parsed,
						};
					}
				}
				break;
			}
			case "square_brackets": {
				const { content } = token;
				let isFacebook = false;
				let fbVersion: PatchVersion | undefined;
				for (const entry of ops.splitAscii(content, 0x3b /* ';' */)) {
					const pair = ops.splitOnceAscii(entry, 0x2f /* '/' */);
					if (pair !== undefined) {
						const [key, val] = pair;
						if (
							ops.equalsAscii(key, "FBAN") ||
							ops.equalsAscii(key, "FB_IAB")
						) {
							isFacebook = true;
						} else if (ops.equalsAscii(key, "FBAV")) {
							isFacebook = true;
							fbVersion = parseVersion3(val, ops);
						}
					}
				}
				if (isFacebook) {
					sawWv = true;
					specificBrowser = {
						name: ops.fromAsciiLiteral("Facebook"),
						version: fbVersion ?? null,
					};
				} else if (!ops.containsAscii(content, ";")) {
					const pair = ops.splitOnceAscii(content, 0x2f /* '/' */);
					if (pair !== undefined) {
						const [name, val] = pair;
						const ver =
							ops.length(name) > 0 ? parseVersion3(val, ops) : undefined;
						if (ver !== undefined) {
							if (isBotName(name, ops)) {
								isBot = true;
							}
							specificBrowser = { name, version: ver };
						} else if (
							ops.length(name) > 0 &&
							(ops.equalsAscii(val, "Android") || ops.equalsAscii(val, "iOS"))
						) {
							specificBrowser = { name, version: null };
						}
					}
				}
				break;
			}
			case "other": {
				const word = token.value;
				if (ops.equalsAscii(word, "Mobile")) {
					isMobile = true;
				} else if (
					ops.equalsAscii(word, "Mozilla") ||
					ops.equalsAscii(word, "Gecko") ||
					ops.equalsAscii(word, "AppleWebKit") ||
					ops.equalsAscii(word, "Version") ||
					ops.equalsAscii(word, "Safari") ||
					ops.equalsAscii(word, "Chrome") ||
					ops.equalsAscii(word, "Firefox") ||
					ops.equalsAscii(word, "like")
				) {
				} else if (ops.equalsAscii(word, "compatible")) {
					isBot = true;
					const next = tokens.next();
					if (next?.kind === "name_sep_number") {
						botBrowser = {
							name: next.name,
							version: parseVersion3(next.number, ops) ?? null,
						};
					} else if (next?.kind === "other") {
						botBrowser = { name: next.value, version: null };
					}
				} else {
					if (ops.equalsAscii(word, "Facebot")) {
						sawFacebot = true;
					} else if (ops.startsWithAscii(word, "BytedanceWebview/")) {
						specificBrowser = {
							name: ops.fromAsciiLiteral("BytedanceWebview"),
							version: null,
						};
					}
					if (
						specificBrowser === undefined &&
						isAsciiAlnumDashUnderscore(word, ops)
					) {
						if (isBotName(word, ops)) {
							isBot = true;
						}
						specificBrowser = { name: word, version: null };
					}
				}
				break;
			}
		}
	}

	// Apple's iMessage / LinkPresentation sends a composite UA masquerading as
	// Facebook and Twitter crawlers so sites serve Open Graph metadata.
	let browser: Browser<T> | null =
		botBrowser === undefined &&
		sawFacebookexternalhit &&
		sawFacebot &&
		sawTwitterbot
			? { name: ops.fromAsciiLiteral("LinkPresentation"), version: null }
			: (botBrowser ?? null);

	const isApplePlatform =
		reportedPlatform.name === "iPhone" ||
		reportedPlatform.name === "iPad" ||
		reportedPlatform.name === "Macintosh";

	browser ??= specificBrowser ?? null;
	if (browser === null && firefox !== undefined) {
		browser = { name: ops.fromAsciiLiteral("Firefox"), version: firefox };
	}
	if (browser === null && chrome !== undefined) {
		browser = { name: ops.fromAsciiLiteral("Chrome"), version: chrome };
	}
	if (
		browser === null &&
		hasSafari &&
		isApplePlatform &&
		version !== undefined
	) {
		browser = {
			name: ops.fromAsciiLiteral("Safari"),
			version: [version[0], version[1], 0],
		};
	}
	if (browser === null && hasAppleWebKit && isApplePlatform) {
		browser = { name: ops.fromAsciiLiteral("WKWebView"), version: null };
	}

	let engine: Engine;
	if (ladybird !== undefined) {
		engine = { name: "ladybird", version: ladybird };
	} else if (servo !== undefined) {
		engine = { name: "servo", version: servo };
	} else if (edgeHtml !== undefined) {
		engine = { name: "edgehtml", major: edgeHtml };
	} else if (chrome !== undefined) {
		engine = { name: "blink", major: chrome[0] };
	} else if (firefox !== undefined) {
		engine = { name: "gecko", major: firefox[0] };
	} else if (hasGecko && geckoRv !== undefined) {
		engine = { name: "gecko", major: geckoRv };
	} else if (hasAppleWebKit) {
		engine = {
			name: "webkit",
			version:
				!isApplePlatform &&
				version !== undefined &&
				version[0] === 4 &&
				version[1] === 0
					? null
					: (version ?? null),
		};
	} else if (trident !== undefined) {
		engine = { name: "trident", major: trident };
	} else {
		engine = { name: "other" };
	}

	const isWebview =
		!isBot &&
		((reportedPlatform.name === "Android" &&
			(sawWv ||
				(engine.name === "blink" &&
					version !== undefined &&
					version[0] === 4 &&
					version[1] === 0))) ||
			(engine.name === "webkit" &&
				isApplePlatform &&
				(browser === null || !ops.equalsAscii(browser.name, "Safari"))));

	return {
		is_mobile: isMobile,
		is_webview: isWebview,
		is_bot: isBot,
		reported_platform: reportedPlatform,
		engine,
		browser,
	};
}

const BOT_SUFFIXES = [
	"bot",
	"Bot",
	"spider",
	"Spider",
	"crawler",
	"Crawler",
	"proxy",
	"Proxy",
] as const;

function isBotName<T extends UaSlice>(name: T, ops: UaOps<T>): boolean {
	if (
		ops.equalsAscii(name, "Chrome-Lighthouse") ||
		ops.equalsAscii(name, "WhatsApp") ||
		ops.equalsAscii(name, "curl") ||
		ops.equalsAscii(name, "GoogleOther") ||
		ops.equalsAscii(name, "Go-http-client") ||
		ops.equalsAscii(name, "node-fetch") ||
		ops.startsWithAscii(name, "meta-") ||
		ops.startsWithAscii(name, "python-") ||
		ops.containsAscii(name, "bot-") ||
		ops.containsAscii(name, "Bot-")
	) {
		return true;
	}
	for (const suffix of BOT_SUFFIXES) {
		if (ops.endsWithAscii(name, suffix)) {
			return true;
		}
	}
	return false;
}

export function parseVersion<T extends UaSlice = string>(
	raw: T,
	ops: UaOps<T> = opsFor(raw),
): MinorVersion | undefined {
	const firstByte = ops.byteAt(raw, 0);
	const version =
		firstByte === 0x76 /* 'v' */ || firstByte === 0x56 /* 'V' */
			? ops.slice(raw, 1)
			: raw;
	const parts = ops.splitAscii(version, 0x2e /* '.' */);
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
	return [major, minor];
}

export function parseVersion3<T extends UaSlice = string>(
	raw: T,
	ops: UaOps<T> = opsFor(raw),
): PatchVersion | undefined {
	const firstByte = ops.byteAt(raw, 0);
	const version =
		firstByte === 0x76 /* 'v' */ || firstByte === 0x56 /* 'V' */
			? ops.slice(raw, 1)
			: raw;
	const parts = ops.splitAscii(version, 0x2e /* '.' */);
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

export function parseLeadingU16(s: UaSlice): number | undefined {
	let value = 0;
	let hasDigits = false;
	const isStr = typeof s === "string";
	for (let i = 0; i < s.length; i++) {
		const code = isStr ? s.charCodeAt(i) : s[i];
		if (code === undefined || code < 0x30 /* '0' */ || code > 0x39 /* '9' */) {
			break;
		}
		hasDigits = true;
		value = value * 10 + (code - 0x30);
		if (value > 65535) {
			return undefined;
		}
	}
	return hasDigits ? value : undefined;
}

function isAsciiAlnumDashUnderscore<T extends UaSlice>(
	s: T,
	ops: UaOps<T>,
): boolean {
	const len = ops.length(s);
	for (let i = 0; i < len; i++) {
		const code = ops.byteAt(s, i);
		if (code === undefined) {
			return false;
		}
		const isAlnum =
			(code >= 0x30 && code <= 0x39) ||
			(code >= 0x41 && code <= 0x5a) ||
			(code >= 0x61 && code <= 0x7a);
		if (!isAlnum && code !== 0x2d /* '-' */ && code !== 0x5f /* '_' */) {
			return false;
		}
	}
	return true;
}
