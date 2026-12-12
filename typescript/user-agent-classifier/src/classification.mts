import type { Browser } from "./browser.mts";
import type { Engine } from "./engine.mts";
import type { Platform } from "./platform.mts";

/**
 * Structured classification parsed from a `User-Agent` string.
 */
export interface Classification {
	/**
	 * `true` when a `Mobile` token is present in the `User-Agent` (for example
	 * `Mobile/15E148`, `Mobile Safari`, or `Mobile` in a parenthesized comment).
	 *
	 * Platform tokens alone (such as `Android` on tablets or `iPad`) do not set
	 * `is_mobile`.
	 */
	readonly is_mobile: boolean;
	/**
	 * `true` when `!is_bot` and the `User-Agent` indicates an embedded WebView or
	 * in-app browser.
	 */
	readonly is_webview: boolean;
	/**
	 * `true` when the `User-Agent` matches automated crawler, link-previewer,
	 * headless browser, or proxy indicators.
	 */
	readonly is_bot: boolean;
	/**
	 * Platform reported by the `User-Agent` string (note that browsers may spoof
	 * or freeze this value, e.g., iPadOS desktop mode reports `Macintosh`).
	 */
	readonly platform: Platform | null;
	readonly engine: Engine | null;
	readonly browser: Browser | null;
}
