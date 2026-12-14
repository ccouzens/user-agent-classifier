import {
	type Browser,
	type BrowserCandidate,
	BrowserPrecedence,
	parsePrefixedBrowser,
	setBrowserCandidate,
	setBrowserCandidateIfHigher,
} from "./browser.mts";
import type { Classification } from "./classification.mts";
import { parseComment } from "./comment.mts";
import type { Engine, PatchVersion } from "./engine.mts";
import type { Platform } from "./platform.mts";
import { Tokenizer } from "./tokenizer.mts";

/**
 * Parses a `User-Agent` header string in a single pass without regular
 * expressions, returning a {@link Classification}.
 *
 * Note that `browser.name` is unbounded; do not use it directly as a
 * high-cardinality metric label without an allowlist or cap.
 */
export function parse(ua: string): Classification {
	const officeBrowser = parseMicrosoftOfficeUa(ua);
	if (officeBrowser !== undefined) {
		return {
			is_mobile: false,
			is_webview: false,
			is_bot: false,
			platform: null,
			engine: null,
			browser: officeBrowser,
		};
	}

	let platform: Platform | null = null;
	let isMobile = false;
	let isBot = false;
	let sawWv = false;

	let firefox: PatchVersion | undefined;
	let chrome: PatchVersion | undefined;
	let explicitEngine: Engine | undefined;
	let trident: PatchVersion | undefined;
	let rv: PatchVersion | undefined;
	let hasGecko = false;
	let version: PatchVersion | undefined;
	let hasSafari = false;
	let hasAppleWebKit = false;
	let browserCandidate: BrowserCandidate | undefined;
	let sawFacebookexternalhit = false;
	let sawFacebot = false;
	let sawTwitterbot = false;

	const tokens = new Tokenizer(ua);
	for (let token = tokens.next(); token !== undefined; token = tokens.next()) {
		switch (token.kind) {
			case "round_brackets": {
				const info = parseComment(token.content, {
					parseVersion,
					parseLeadingU16,
				});
				isMobile ||= info.is_mobile;
				sawWv ||= info.is_webview;
				isBot ||= info.is_bot;
				if (info.trident !== undefined) {
					trident = info.trident;
				}
				if (info.rv !== undefined) {
					rv = info.rv;
				}
				if (
					info.platform !== undefined &&
					(platform === null || platform.name === "Linux")
				) {
					platform = info.platform;
				}
				if (info.browser !== undefined) {
					browserCandidate = setBrowserCandidate(
						browserCandidate,
						info.browser.browser,
						info.browser.precedence,
					);
				}
				break;
			}
			case "name_sep_number": {
				const { name, number } = token;
				switch (name) {
					case "AppId":
					case "AppVersion":
					case "CFNetwork":
					case "Darwin":
					case "Electron":
					case "FBNV":
					case "JsSdk":
					case "Mozilla":
					case "NV":
					case "NW":
					case "NetType":
					case "SA":
					case "SAPublic":
					case "Spark":
					case "TA":
					case "WebView":
					case "app_version":
					case "denylistedbackend":
					case "isDarkMode":
						break;
					case "Gecko":
						hasGecko = true;
						break;
					case "AppleWebKit":
						hasAppleWebKit = true;
						break;
					case "Mobile":
						isMobile = true;
						break;
					case "Version":
						version = parseVersion(number);
						break;
					case "Safari":
						hasSafari = true;
						break;
					case "Chrome":
						chrome = parseVersion(number);
						break;
					case "Firefox":
						firefox = parseVersion(number);
						break;
					case "GoogleMessages":
						browserCandidate = setBrowserCandidate(
							browserCandidate,
							{ name, version: parseVersion(number) ?? null },
							BrowserPrecedence.Bot,
						);
						break;
					default: {
						const parsed = parseVersion(number) ?? null;
						const browser: Browser = { name, version: parsed };
						switch (name) {
							case "HeadlessChrome":
								isBot = true;
								chrome = parsed ?? undefined;
								break;
							case "Ladybird":
								explicitEngine = { name: "ladybird", version: parsed };
								break;
							case "Servo":
								explicitEngine = { name: "servo", version: parsed };
								break;
							case "Edge":
								if (parsed !== null && parsed[0] <= 18) {
									explicitEngine = { name: "edgehtml", version: parsed };
								}
								break;
							case "facebookexternalhit":
								sawFacebookexternalhit = true;
								break;
							case "Twitterbot":
								sawTwitterbot = true;
								break;
						}
						if (isBotName(name)) {
							isBot = true;
						}
						if (
							!(
								name === "OculusBrowser" &&
								browserCandidate?.browser.name === "PicoBrowser"
							)
						) {
							browserCandidate = setBrowserCandidate(
								browserCandidate,
								browser,
								BrowserPrecedence.Specific,
							);
						}
						break;
					}
				}
				break;
			}
			case "square_brackets": {
				const { content } = token;
				let isFacebook = false;
				let fbVersion: PatchVersion | undefined;
				for (const entry of content.split(";")) {
					const pair = splitOnce(entry, "/");
					if (pair !== undefined) {
						const [key, val] = pair;
						if (key === "FBAN" || key === "FB_IAB") {
							isFacebook = true;
						} else if (key === "FBAV") {
							isFacebook = true;
							fbVersion = parseVersion(val);
						}
					}
				}
				if (isFacebook) {
					sawWv = true;
					browserCandidate = setBrowserCandidate(
						browserCandidate,
						{
							name: "Facebook",
							version: fbVersion ?? null,
						},
						BrowserPrecedence.Specific,
					);
				} else if (!content.includes(";")) {
					const pair = splitOnce(content, "/");
					if (pair !== undefined) {
						const [name, val] = pair;
						const ver = name.length > 0 ? parseVersion(val) : undefined;
						if (ver !== undefined) {
							if (isBotName(name)) {
								isBot = true;
							}
							browserCandidate = setBrowserCandidate(
								browserCandidate,
								{ name, version: ver },
								BrowserPrecedence.Specific,
							);
						} else if (
							name.length > 0 &&
							(val === "Android" || val === "iOS")
						) {
							browserCandidate = setBrowserCandidate(
								browserCandidate,
								{ name, version: null },
								BrowserPrecedence.Specific,
							);
						}
					}
				}
				break;
			}
			case "other": {
				const word = token.value;
				switch (word) {
					case "Mobile":
						isMobile = true;
						break;
					case "Mozilla":
					case "Gecko":
					case "AppleWebKit":
					case "Version":
					case "Safari":
					case "Chrome":
					case "Firefox":
					case "like":
						break;
					case "compatible": {
						isBot = true;
						const next = tokens.next();
						if (next?.kind === "name_sep_number") {
							browserCandidate = setBrowserCandidate(
								browserCandidate,
								{
									name: next.name,
									version: parseVersion(next.number) ?? null,
								},
								BrowserPrecedence.Bot,
							);
						} else if (next?.kind === "other") {
							browserCandidate = setBrowserCandidate(
								browserCandidate,
								{ name: next.value, version: null },
								BrowserPrecedence.Bot,
							);
						}
						break;
					}
					default: {
						if (word === "Facebot") {
							sawFacebot = true;
						} else if (word.startsWith("BytedanceWebview/")) {
							const currentName = browserCandidate?.browser.name;
							if (
								currentName !== "musical_ly" &&
								currentName !== "aweme" &&
								currentName !== "trill"
							) {
								browserCandidate = setBrowserCandidate(
									browserCandidate,
									{ name: "BytedanceWebview", version: null },
									BrowserPrecedence.Specific,
								);
							}
						} else if (word.startsWith("musical_ly_")) {
							const ver =
								parseVersion(word.slice("musical_ly_".length)) ?? null;
							browserCandidate = setBrowserCandidate(
								browserCandidate,
								{ name: "musical_ly", version: ver },
								BrowserPrecedence.Specific,
							);
						} else if (word.startsWith("aweme_")) {
							const ver = parseVersion(word.slice("aweme_".length)) ?? null;
							browserCandidate = setBrowserCandidate(
								browserCandidate,
								{ name: "aweme", version: ver },
								BrowserPrecedence.Specific,
							);
						} else if (word.startsWith("trill_")) {
							const ver = parseVersion(word.slice("trill_".length)) ?? null;
							browserCandidate = setBrowserCandidate(
								browserCandidate,
								{ name: "trill", version: ver },
								BrowserPrecedence.Specific,
							);
						}
						if (isAsciiAlnumDashUnderscore(word)) {
							if (isBotName(word)) {
								isBot = true;
							}
							browserCandidate = setBrowserCandidateIfHigher(
								browserCandidate,
								{ name: word, version: null },
								BrowserPrecedence.Fallback,
							);
						}
						break;
					}
				}
				break;
			}
		}
	}

	// Apple's iMessage / LinkPresentation sends a composite UA masquerading as
	// Facebook and Twitter crawlers so sites serve Open Graph metadata.
	if (sawFacebookexternalhit && sawFacebot && sawTwitterbot) {
		browserCandidate = setBrowserCandidateIfHigher(
			browserCandidate,
			{ name: "LinkPresentation", version: null },
			BrowserPrecedence.Bot,
		);
	}

	const isApplePlatform =
		platform?.name === "iPhone" ||
		platform?.name === "iPad" ||
		platform?.name === "Macintosh";

	let browser: Browser | null = browserCandidate?.browser ?? null;
	if (browser === null && firefox !== undefined) {
		browser = { name: "Firefox", version: firefox };
	}
	if (browser === null && chrome !== undefined) {
		browser = { name: "Chrome", version: chrome };
	}
	if (
		browser === null &&
		hasSafari &&
		isApplePlatform &&
		version !== undefined
	) {
		browser = { name: "Safari", version };
	}
	if (browser === null && hasAppleWebKit && isApplePlatform) {
		browser = { name: "WKWebView", version: null };
	}
	if (browser === null && trident !== undefined && trident[0] >= 7) {
		browser = {
			name: "MSIE",
			version: rv ?? null,
		};
	}
	if (browser?.name === "MSIE") {
		isBot = true;
	}

	let engine: Engine | null;
	if (explicitEngine !== undefined) {
		engine = explicitEngine;
	} else if (chrome !== undefined) {
		engine = { name: "blink", version: chrome };
	} else if (firefox !== undefined) {
		engine = { name: "gecko", version: firefox };
	} else if (hasGecko && rv !== undefined) {
		engine = { name: "gecko", version: rv };
	} else if (hasAppleWebKit) {
		engine = {
			name: "webkit",
			version:
				!isApplePlatform &&
				version !== undefined &&
				version[0] === 4 &&
				version[1] === 0 &&
				version[2] === 0
					? null
					: (version ?? null),
		};
	} else if (trident !== undefined) {
		engine = { name: "trident", version: trident };
	} else {
		engine = null;
	}

	const isWebview =
		!isBot &&
		((platform?.name === "Android" &&
			(sawWv ||
				(engine?.name === "blink" &&
					version !== undefined &&
					version[0] === 4 &&
					version[1] === 0 &&
					version[2] === 0))) ||
			(engine?.name === "webkit" &&
				isApplePlatform &&
				browser?.name !== "Safari"));

	return {
		is_mobile: isMobile,
		is_webview: isWebview,
		is_bot: isBot,
		platform: platform,
		engine,
		browser,
	};
}

function parseMicrosoftOfficeUa(ua: string): Browser | undefined {
	if (ua === "Microsoft Office Protocol Discovery") {
		return { name: ua, version: null };
	}
	return parsePrefixedBrowser(
		ua,
		[
			"Microsoft Office Outlook",
			"Microsoft Office PowerPoint",
			"Microsoft Office Word",
		],
		parseVersion,
	);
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

function isBotName(name: string): boolean {
	if (
		name === "Apache-HttpClient" ||
		name === "Chrome-Lighthouse" ||
		name === "GoogleOther" ||
		name === "Go-http-client" ||
		name === "Java" ||
		name === "PostmanRuntime" ||
		name === "Scrapy" ||
		name === "Wget" ||
		name === "WhatsApp" ||
		name === "axios" ||
		name === "curl" ||
		name === "node-fetch" ||
		name === "okhttp" ||
		name === "outbrain" ||
		name === "undici" ||
		name.startsWith("meta-") ||
		name.startsWith("python-") ||
		name.includes("bot-") ||
		name.includes("Bot-")
	) {
		return true;
	}
	for (const suffix of BOT_SUFFIXES) {
		if (name.endsWith(suffix)) {
			return true;
		}
	}
	return false;
}

export function parseVersion(raw: string): PatchVersion | undefined {
	const version =
		raw.startsWith("v") || raw.startsWith("V") ? raw.slice(1) : raw;
	const parts = version.split(".");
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

export function parseLeadingU16(s: string): number | undefined {
	let value = 0;
	let hasDigits = false;
	for (let i = 0; i < s.length; i++) {
		const code = s.charCodeAt(i);
		if (code < 0x30 /* '0' */ || code > 0x39 /* '9' */) {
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

function splitOnce(s: string, sep: string): [string, string] | undefined {
	const idx = s.indexOf(sep);
	if (idx === -1) {
		return undefined;
	}
	return [s.slice(0, idx), s.slice(idx + sep.length)];
}

function isAsciiAlnumDashUnderscore(s: string): boolean {
	for (let i = 0; i < s.length; i++) {
		const code = s.charCodeAt(i);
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
