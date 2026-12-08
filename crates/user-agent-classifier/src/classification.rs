#[cfg(feature = "serde")]
use serde::{Serialize, ser::SerializeStruct};

use super::{Browser, Engine, ReportedPlatform};

/**
Structured classification parsed from a `User-Agent` string.
*/
#[derive(Debug, PartialEq, Eq, Hash)]
pub struct Classification<'a, S: ?Sized = str> {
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
    pub reported_platform: ReportedPlatform,
    pub engine: Engine,
    pub browser: Option<Browser<'a, S>>,
}

impl<S: ?Sized> Clone for Classification<'_, S> {
    fn clone(&self) -> Self {
        *self
    }
}

impl<S: ?Sized> Copy for Classification<'_, S> {}

#[cfg(feature = "serde")]
impl<S: ?Sized + Serialize> Serialize for Classification<'_, S> {
    fn serialize<Ser: serde::Serializer>(&self, serializer: Ser) -> Result<Ser::Ok, Ser::Error> {
        let len = usize::from(self.is_mobile)
            + usize::from(self.is_webview)
            + usize::from(self.is_bot)
            + 1
            + usize::from(self.reported_platform.version().is_some())
            + 2;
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
        state.serialize_field("reported_platform", &self.reported_platform)?;
        if let Some(version) = self.reported_platform.version() {
            state.serialize_field("reported_platform_version", &version)?;
        }
        state.serialize_field("engine", &self.engine)?;
        state.serialize_field("browser", &self.browser)?;
        state.end()
    }
}
