/*!
Zero-allocation, regex-free, `no_std` Rust `User-Agent` classifier for
observability — extracts rendering engine, platform, mobile, WebView, bot, and
browser.

[`parse`] scans the `User-Agent` string in a single pass without heap
allocations or regular expressions and returns a [`Classification`] with
`browser.name` borrowed directly from the input slice.

# Usage

```
use user_agent_classifier::{
    Browser, BrowserName, Classification, Engine, EngineName, Platform, PlatformName, parse,
};

let ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
let parsed = parse(ua);

assert!(matches!(
    parsed,
    Classification {
        is_mobile: true,
        is_webview: false,
        is_bot: false,
        platform: Some(Platform {
            name: PlatformName::IPhone,
            version: Some((27, 2, 0)),
            is_version_frozen: false,
            ..
        }),
        engine: Some(Engine {
            name: EngineName::WebKit,
            version: Some((27, 2, 0)),
            ..
        }),
        browser: Some(Browser {
            name: BrowserName::Sliced("Safari"),
            version: Some((27, 2, 0)),
            ..
        }),
        ..
    }
));
```

# Cargo features

- `serde` (enabled by default): Implements `serde::Serialize` for
  [`Classification`], [`Platform`], [`PlatformName`],
  [`Engine`], [`EngineName`], [`Browser`], and [`BrowserName`]. Disable with
  `default-features = false` for zero runtime dependencies.
*/

#![no_std]
#![forbid(unsafe_code)]
#![cfg_attr(
    not(test),
    deny(
        clippy::arithmetic_side_effects,
        clippy::expect_used,
        clippy::indexing_slicing,
        clippy::panic,
        clippy::pedantic,
        clippy::string_slice,
        clippy::todo,
        clippy::unimplemented,
        clippy::unreachable,
        clippy::unwrap_used,
    ),
    allow(clippy::doc_markdown, clippy::too_many_lines)
)]

#[cfg(test)]
extern crate std;

mod browser;
mod browser_name;
mod classification;
mod comment;
mod engine;
mod engine_name;
mod parse;
mod platform;
mod platform_name;
mod tokenizer;
mod ua_slice;

pub use browser::Browser;
pub use browser_name::BrowserName;
pub use classification::Classification;
pub use engine::Engine;
pub use engine_name::EngineName;
pub use parse::parse;
pub use platform::Platform;
pub use platform_name::PlatformName;
pub use ua_slice::UaSlice;
