#[cfg(feature = "serde")]
use serde::{Serialize, ser::SerializeStruct};

use super::{Browser, Engine, ReportedPlatform};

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
    `true` when `!is_bot` and the `User-Agent` indicates an embedded WebView or
    in-app browser:
    */
    pub is_webview: bool,
    /**
    `true` when the `User-Agent` matches automated crawler, link-previewer,
    headless browser, or proxy indicators:

    - `compatible`, `+http://`/`+https://` URLs, or `via …` in parenthesized
      comments
    - `HeadlessChrome`
    - Product or token names equal to `"Chrome-Lighthouse"`, starting with
      `"meta-"`, or ending with `bot`/`Bot`, `spider`/`Spider`,
      `crawler`/`Crawler`, or `proxy`/`Proxy`
    */
    pub is_bot: bool,
    pub reported_platform: Option<ReportedPlatform>,
    pub engine: Option<Engine>,
    pub browser: Option<Browser<S>>,
}

#[cfg(feature = "serde")]
impl<S: Serialize> Serialize for Classification<S> {
    fn serialize<Ser: serde::Serializer>(&self, serializer: Ser) -> Result<Ser::Ok, Ser::Error> {
        let version = self.reported_platform.and_then(|p| p.version);
        let len = 3usize
            .saturating_add(usize::from(self.is_mobile))
            .saturating_add(usize::from(self.is_webview))
            .saturating_add(usize::from(self.is_bot))
            .saturating_add(usize::from(version.is_some()));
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
        state.serialize_field("reported_platform", &self.reported_platform.map(|p| p.name))?;
        if let Some(version) = version {
            state.serialize_field("reported_platform_version", &version)?;
        }
        state.serialize_field("engine", &self.engine)?;
        state.serialize_field("browser", &self.browser)?;
        state.end()
    }
}
