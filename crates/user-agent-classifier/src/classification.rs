#[cfg(feature = "serde")]
use serde::Serialize;

use super::{Browser, Engine, Platform};

/**
Structured classification parsed from a `User-Agent` string.
*/
#[non_exhaustive]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize))]
pub struct Classification<S> {
    /**
    `true` when a `Mobile` token is present in the `User-Agent` (for example
    `Mobile/15E148`, `Mobile Safari`, or `Mobile` in a parenthesized comment).

    Platform tokens alone (such as `Android` on tablets or `iPad`) do not set
    `is_mobile`.
    */
    pub is_mobile: bool,
    /**
    `true` when `!is_bot` and the `User-Agent` indicates an embedded WebView,
    in-app browser, or `WKWebView`-based browser:

    - On `Android`: `; wv` in a parenthesized comment, Facebook
      in-app tokens (`FBAN`/`FB_IAB`/`FBAV`), or `Blink` with `Version/4.0`
    - On `iPhone`, `iPad`, or `Macintosh`: `WebKit` engine with any browser
      other than `Safari` (deliberately including standalone iOS browsers such
      as `CriOS`, `FxiOS`, and `EdgiOS`, which all run on `WKWebView` and
      inject custom JavaScript)
    */
    pub is_webview: bool,
    /**
    `true` when the `User-Agent` matches automated crawler, link-previewer,
    headless browser, HTTP client, or proxy indicators (as well as Internet
    Explorer `MSIE`, which is deliberately treated as bot/spoofed traffic in
    2026):

    - `compatible`, `+http://`/`+https://` URLs, or `via …` in parenthesized
      comments
    - `HeadlessChrome`
    - `MSIE` (Internet Explorer 5–11)
    - Common HTTP clients/runtimes (`curl`, `Wget`, `axios`, `okhttp`,
      `undici`, `PostmanRuntime`, `Go-http-client`, `node-fetch`, `python-*`,
      `Java`, `Apache-HttpClient`) and crawlers (`Scrapy`, `outbrain`)
    - Product or token names equal to `"Chrome-Lighthouse"`, `"GoogleOther"`,
      `"WhatsApp"`, starting with `"meta-"`, or ending with `bot`/`Bot`,
      `spider`/`Spider`, `crawler`/`Crawler`, or `proxy`/`Proxy`
    */
    pub is_bot: bool,
    /**
    Platform reported by the `User-Agent` string (note that browsers may spoof
    or freeze this value, e.g., iPadOS desktop mode reports `Macintosh`).
    */
    pub platform: Option<Platform>,
    pub engine: Option<Engine>,
    pub browser: Option<Browser<S>>,
}
