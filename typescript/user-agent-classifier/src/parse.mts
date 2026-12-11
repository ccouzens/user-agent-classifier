import type { Browser } from "./browser.mts";
import type { Classification } from "./classification.mts";
import { parseComment } from "./comment.mts";
import type { Engine, MinorVersion, PatchVersion } from "./engine.mts";
import type { ReportedPlatform } from "./reported_platform.mts";
import { Tokenizer } from "./tokenizer.mts";

/**
 * Parses a `User-Agent` header string in a single pass without regular
 * expressions, returning a {@link Classification}.
 *
 * Note that `browser.name` is unbounded; do not use it directly as a
 * high-cardinality metric label without an allowlist or cap.
 */
export function parse(ua: string): Classification {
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
	let specificBrowser: Browser | undefined;
	let botBrowser: Browser | undefined;
	let sawFacebookexternalhit = false;
	let sawFacebot = false;
	let sawTwitterbot = false;

	const tokens = new Tokenizer(ua);
	for (let token = tokens.next(); token !== undefined; token = tokens.next()) {
		switch (token.kind) {
			case "round_brackets": {
				const info = parseComment(token.content, {
					parseVersion,
					parseVersion3,
					parseLeadingU16,
				});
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
				switch (name) {
					case "Mozilla":
					case "FBNV":
					case "NW":
					case "NV":
					case "Electron":
					case "CFNetwork":
					case "Darwin":
					case "WebView":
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
						chrome = parseVersion3(number);
						break;
					case "HeadlessChrome": {
						const parsed = parseVersion3(number);
						isBot = true;
						chrome = parsed;
						specificBrowser = { name, version: parsed ?? null };
						break;
					}
					case "Firefox":
						firefox = parseVersion3(number);
						break;
					case "Ladybird": {
						const parsed = parseVersion3(number) ?? null;
						ladybird = parsed;
						specificBrowser = {
							name,
							version: parsed,
						};
						break;
					}
					case "Servo": {
						const parsed = parseVersion3(number) ?? null;
						servo = parsed;
						specificBrowser = {
							name,
							version: parsed,
						};
						break;
					}
					case "Edge": {
						const parsed = parseVersion3(number) ?? null;
						edgeHtml =
							parsed !== null && parsed[0] <= 18 ? parsed[0] : undefined;
						specificBrowser = {
							name,
							version: parsed,
						};
						break;
					}
					default: {
						const parsed = parseVersion3(number) ?? null;
						if (name === "GoogleMessages") {
							botBrowser = {
								name,
								version: parsed,
							};
						} else if (name === "facebookexternalhit") {
							sawFacebookexternalhit = true;
						} else if (name === "Twitterbot") {
							sawTwitterbot = true;
						}
						if (isBotName(name)) {
							isBot = true;
						}
						if (
							!(
								name === "OculusBrowser" &&
								specificBrowser?.name === "PicoBrowser"
							)
						) {
							specificBrowser = {
								name,
								version: parsed,
							};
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
							fbVersion = parseVersion3(val);
						}
					}
				}
				if (isFacebook) {
					sawWv = true;
					specificBrowser = {
						name: "Facebook",
						version: fbVersion ?? null,
					};
				} else if (!content.includes(";")) {
					const pair = splitOnce(content, "/");
					if (pair !== undefined) {
						const [name, val] = pair;
						const ver = name.length > 0 ? parseVersion3(val) : undefined;
						if (ver !== undefined) {
							if (isBotName(name)) {
								isBot = true;
							}
							specificBrowser = { name, version: ver };
						} else if (
							name.length > 0 &&
							(val === "Android" || val === "iOS")
						) {
							specificBrowser = { name, version: null };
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
							botBrowser = {
								name: next.name,
								version: parseVersion3(next.number) ?? null,
							};
						} else if (next?.kind === "other") {
							botBrowser = { name: next.value, version: null };
						}
						break;
					}
					default: {
						if (word === "Facebot") {
							sawFacebot = true;
						} else if (word.startsWith("BytedanceWebview/")) {
							specificBrowser = { name: "BytedanceWebview", version: null };
						}
						if (
							specificBrowser === undefined &&
							isAsciiAlnumDashUnderscore(word)
						) {
							if (isBotName(word)) {
								isBot = true;
							}
							specificBrowser = { name: word, version: null };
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
	let browser: Browser | null =
		botBrowser === undefined &&
		sawFacebookexternalhit &&
		sawFacebot &&
		sawTwitterbot
			? { name: "LinkPresentation", version: null }
			: (botBrowser ?? null);

	const isApplePlatform =
		reportedPlatform.name === "iPhone" ||
		reportedPlatform.name === "iPad" ||
		reportedPlatform.name === "Macintosh";

	browser ??= specificBrowser ?? null;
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
		browser = { name: "Safari", version: [version[0], version[1], 0] };
	}
	if (browser === null && hasAppleWebKit && isApplePlatform) {
		browser = { name: "WKWebView", version: null };
	}
	if (browser === null && trident !== undefined && trident >= 7) {
		browser = {
			name: "MSIE",
			version: geckoRv !== undefined ? [geckoRv, 0, 0] : null,
		};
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
				browser?.name !== "Safari"));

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

function isBotName(name: string): boolean {
	if (
		name === "Chrome-Lighthouse" ||
		name === "WhatsApp" ||
		name === "curl" ||
		name === "GoogleOther" ||
		name === "Go-http-client" ||
		name === "node-fetch" ||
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

export function parseVersion(raw: string): MinorVersion | undefined {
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
	return [major, minor];
}

export function parseVersion3(raw: string): PatchVersion | undefined {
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
