#[cfg(feature = "serde")]
use serde::{Serialize, ser::SerializeStruct};

use super::{Browser, Engine, Platform};

/**
Structured classification parsed from a `User-Agent` string.
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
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

    - On `Android`: `; wv` in a parenthesized comment, `WebView/...`, Facebook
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

#[cfg(feature = "serde")]
impl<S: Serialize> Serialize for Classification<S> {
    fn serialize<Ser: serde::Serializer>(&self, serializer: Ser) -> Result<Ser::Ok, Ser::Error> {
        let platform_version = self.platform.and_then(|p| p.version);
        let is_platform_version_frozen = self.platform.is_some_and(|p| p.is_version_frozen);
        let engine_version = self.engine.and_then(|e| e.version);
        let browser_version = self.browser.as_ref().and_then(|b| b.version);
        let len = 3usize
            .saturating_add(usize::from(self.is_mobile))
            .saturating_add(usize::from(self.is_webview))
            .saturating_add(usize::from(self.is_bot))
            .saturating_add(usize::from(platform_version.is_some()))
            .saturating_add(usize::from(is_platform_version_frozen))
            .saturating_add(usize::from(engine_version.is_some()))
            .saturating_add(usize::from(browser_version.is_some()));
        let mut state = serializer.serialize_struct("Classification", len)?;
        if self.is_mobile {
            state.serialize_field("is_mobile", &true)?;
        }
        if self.is_webview {
            state.serialize_field("is_webview", &true)?;
        }
        if self.is_bot {
            state.serialize_field("is_bot", &true)?;
        }
        state.serialize_field("platform", &self.platform.map(|p| p.name))?;
        if let Some(version) = platform_version {
            state.serialize_field("platform_version", &version)?;
        }
        if is_platform_version_frozen {
            state.serialize_field("is_platform_version_frozen", &true)?;
        }
        state.serialize_field("engine", &self.engine.map(|e| e.name))?;
        if let Some(version) = engine_version {
            state.serialize_field("engine_version", &version)?;
        }
        state.serialize_field("browser", &self.browser.as_ref().map(|b| &b.name))?;
        if let Some(version) = browser_version {
            state.serialize_field("browser_version", &version)?;
        }
        state.end()
    }
}
