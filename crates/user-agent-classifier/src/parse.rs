use super::{
    Browser, Classification, Engine, ReportedPlatform,
    comment::parse_comment,
    tokenizer::{Tokenizer, UaToken},
};

/**
Parses a `User-Agent` header string in a single pass without heap allocations
or regular expressions, returning a [`Classification`] with `browser.name`
borrowed from `ua`.

Note that `browser.name` is unbounded; do not use it directly as a
high-cardinality metric label without an allowlist or cap.

# Examples

```
use user_agent_classifier::{Engine, ReportedPlatform, parse};

let ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
let parsed = parse(ua);

assert!(parsed.is_mobile);
assert!(!parsed.is_webview);
assert!(!parsed.is_bot);
assert_eq!(parsed.reported_platform, ReportedPlatform::IPhone { version: Some((27, 2, 0)) });
assert_eq!(parsed.engine, Engine::WebKit { version: Some((27, 2)) });
assert_eq!(parsed.browser.map(|b| (b.name, b.version)), Some(("Safari", Some((27, 2, 0)))));
```
*/
pub fn parse(ua: &str) -> Classification<'_> {
    let mut reported_platform = ReportedPlatform::Other;
    let mut is_mobile = false;
    let mut is_bot = false;
    let mut saw_wv = false;

    let mut firefox = None;
    let mut chrome = None;
    let mut ladybird = None;
    let mut servo = None;
    let mut edge_html = None;
    let mut trident = None;
    let mut gecko_rv = None;
    let mut has_gecko = false;
    let mut version = None;
    let mut has_safari = false;
    let mut has_apple_webkit = false;
    let mut specific_browser = None;
    let mut bot_browser = None;
    let mut saw_facebookexternalhit = false;
    let mut saw_facebot = false;
    let mut saw_twitterbot = false;

    let mut tokens = Tokenizer::new(ua);
    while let Some(token) = tokens.next() {
        match token {
            UaToken::RoundBrackets(comment) => {
                let info = parse_comment(comment);
                is_mobile |= info.is_mobile;
                saw_wv |= info.is_webview;
                is_bot |= info.is_bot;
                if let Some(major) = info.trident {
                    trident = Some(major);
                }
                if let Some(major) = info.gecko_rv {
                    gecko_rv = Some(major);
                }
                if let Some(platform) = info.reported_platform
                    && matches!(
                        reported_platform,
                        ReportedPlatform::Other | ReportedPlatform::Linux
                    )
                {
                    reported_platform = platform;
                }
                if let Some(browser) = info.specific_browser {
                    specific_browser = Some(browser);
                }
                if let Some(browser) = info.bot_browser {
                    bot_browser = Some(browser);
                }
            }
            UaToken::NameSepNumber { name, number } => match name {
                "Mozilla" | "FBNV" | "NW" | "NV" | "Electron" | "CFNetwork" | "Darwin"
                | "WebView" => {}
                "Gecko" => has_gecko = true,
                "AppleWebKit" => has_apple_webkit = true,
                "Mobile" => is_mobile = true,
                "Version" => version = parse_version(number),
                "Safari" => has_safari = true,
                "Chrome" => chrome = parse_version_3(number),
                "HeadlessChrome" => {
                    let parsed = parse_version_3(number);
                    is_bot = true;
                    chrome = parsed;
                    specific_browser = Some(Browser {
                        name,
                        version: parsed,
                    });
                }
                "Firefox" => firefox = parse_version_3(number),
                "Ladybird" => {
                    let parsed = parse_version_3(number);
                    ladybird = Some(parsed);
                    specific_browser = Some(Browser {
                        name,
                        version: parsed,
                    });
                }
                "Servo" => {
                    let parsed = parse_version_3(number);
                    servo = Some(parsed);
                    specific_browser = Some(Browser {
                        name,
                        version: parsed,
                    });
                }
                "Edge" => {
                    let parsed = parse_version_3(number);
                    edge_html = parsed.map(|(major, _, _)| major).filter(|&m| m <= 18);
                    specific_browser = Some(Browser {
                        name,
                        version: parsed,
                    });
                }
                _ => {
                    let parsed = parse_version_3(number);
                    if name == "GoogleMessages" {
                        bot_browser = Some(Browser {
                            name,
                            version: parsed,
                        });
                    } else if name == "facebookexternalhit" {
                        saw_facebookexternalhit = true;
                    } else if name == "Twitterbot" {
                        saw_twitterbot = true;
                    }
                    if is_bot_name(name) {
                        is_bot = true;
                    }
                    if !(name == "OculusBrowser"
                        && specific_browser
                            .as_ref()
                            .is_some_and(|b| b.name == "PicoBrowser"))
                    {
                        specific_browser = Some(Browser {
                            name,
                            version: parsed,
                        });
                    }
                }
            },
            UaToken::SquareBrackets(content) => {
                let mut is_facebook = false;
                let mut fb_version = None;
                for entry in content.split(';') {
                    if let Some((key, val)) = entry.split_once('/') {
                        match key {
                            "FBAN" | "FB_IAB" => is_facebook = true,
                            "FBAV" => {
                                is_facebook = true;
                                fb_version = parse_version_3(val);
                            }
                            _ => {}
                        }
                    }
                }
                if is_facebook {
                    saw_wv = true;
                    specific_browser = Some(Browser {
                        name: "Facebook",
                        version: fb_version,
                    });
                } else if !content.contains(';')
                    && let Some((name, val)) = content.split_once('/')
                    && !name.is_empty()
                {
                    if let Some(ver) = parse_version_3(val) {
                        if is_bot_name(name) {
                            is_bot = true;
                        }
                        specific_browser = Some(Browser {
                            name,
                            version: Some(ver),
                        });
                    } else if matches!(val, "Android" | "iOS") {
                        specific_browser = Some(Browser {
                            name,
                            version: None,
                        });
                    }
                }
            }
            UaToken::Other("Mobile") => is_mobile = true,
            UaToken::Other(
                "Mozilla" | "Gecko" | "AppleWebKit" | "Version" | "Safari" | "Chrome" | "Firefox"
                | "like",
            ) => {}
            UaToken::Other("compatible") => {
                is_bot = true;
                match tokens.next() {
                    Some(UaToken::NameSepNumber { name, number }) => {
                        bot_browser = Some(Browser {
                            name,
                            version: parse_version_3(number),
                        });
                    }
                    Some(UaToken::Other(name)) => {
                        bot_browser = Some(Browser {
                            name,
                            version: None,
                        });
                    }
                    _ => {}
                }
            }
            UaToken::Other(word) => {
                if word == "Facebot" {
                    saw_facebot = true;
                } else if word.starts_with("BytedanceWebview/") {
                    specific_browser = Some(Browser {
                        name: "BytedanceWebview",
                        version: None,
                    });
                }
                if specific_browser.is_none()
                    && word
                        .bytes()
                        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
                {
                    if is_bot_name(word) {
                        is_bot = true;
                    }
                    specific_browser = Some(Browser {
                        name: word,
                        version: None,
                    });
                }
            }
        }
    }

    let is_apple_platform = matches!(
        reported_platform,
        ReportedPlatform::IPhone { .. }
            | ReportedPlatform::IPad { .. }
            | ReportedPlatform::Macintosh { .. }
    );

    // Apple's iMessage / LinkPresentation sends a composite UA masquerading as
    // Facebook and Twitter crawlers so sites serve Open Graph metadata.
    let browser =
        if bot_browser.is_none() && saw_facebookexternalhit && saw_facebot && saw_twitterbot {
            Some(Browser {
                name: "LinkPresentation",
                version: None,
            })
        } else {
            bot_browser
        }
        .or(specific_browser)
        .or_else(|| {
            firefox.map(|v| Browser {
                name: "Firefox",
                version: Some(v),
            })
        })
        .or_else(|| {
            chrome.map(|v| Browser {
                name: "Chrome",
                version: Some(v),
            })
        })
        .or_else(|| {
            version
                .filter(|_| has_safari && is_apple_platform)
                .map(|(major, minor)| Browser {
                    name: "Safari",
                    version: Some((major, minor, 0)),
                })
        })
        .or_else(|| {
            (has_apple_webkit && is_apple_platform).then_some(Browser {
                name: "WKWebView",
                version: None,
            })
        });

    let engine = if let Some(version) = ladybird {
        Engine::Ladybird { version }
    } else if let Some(version) = servo {
        Engine::Servo { version }
    } else if let Some(major) = edge_html {
        Engine::EdgeHTML { major }
    } else if let Some((major, _, _)) = chrome {
        Engine::Blink { major }
    } else if let Some((major, _, _)) = firefox {
        Engine::Gecko { major }
    } else if has_gecko && let Some(major) = gecko_rv {
        Engine::Gecko { major }
    } else if has_apple_webkit {
        Engine::WebKit {
            version: if !is_apple_platform && version == Some((4, 0)) {
                None
            } else {
                version
            },
        }
    } else if let Some(major) = trident {
        Engine::Trident { major }
    } else {
        Engine::Other
    };

    let is_webview = !is_bot
        && ((matches!(reported_platform, ReportedPlatform::Android { .. })
            && (saw_wv || (matches!(engine, Engine::Blink { .. }) && version == Some((4, 0)))))
            || (matches!(engine, Engine::WebKit { .. })
                && is_apple_platform
                && !browser.is_some_and(|b| b.name == "Safari")));

    Classification {
        is_mobile,
        is_webview,
        is_bot,
        reported_platform,
        engine,
        browser,
    }
}

fn is_bot_name(name: &str) -> bool {
    matches!(
        name,
        "Chrome-Lighthouse" | "WhatsApp" | "curl" | "GoogleOther" | "Go-http-client" | "node-fetch"
    ) || name.starts_with("meta-")
        || name.starts_with("python-")
        || name.contains("bot-")
        || name.contains("Bot-")
        || [
            "bot", "Bot", "spider", "Spider", "crawler", "Crawler", "proxy", "Proxy",
        ]
        .iter()
        .any(|suffix| name.ends_with(suffix))
}

pub(super) fn parse_version(version: &str) -> Option<(u16, u16)> {
    let version = version.strip_prefix(['v', 'V']).unwrap_or(version);
    let mut parts = version.split('.');
    let major = parse_leading_u16(parts.next()?)?;
    let minor = parts.next().and_then(parse_leading_u16).unwrap_or(0);
    Some((major, minor))
}

pub(super) fn parse_version_3(version: &str) -> Option<(u16, u16, u16)> {
    let version = version.strip_prefix(['v', 'V']).unwrap_or(version);
    let mut parts = version.split('.');
    let major = parse_leading_u16(parts.next()?)?;
    let minor = parts.next().and_then(parse_leading_u16).unwrap_or(0);
    let patch = parts.next().and_then(parse_leading_u16).unwrap_or(0);
    Some((major, minor, patch))
}

pub(super) fn parse_leading_u16(s: &str) -> Option<u16> {
    let digits_end = s
        .bytes()
        .position(|b| !b.is_ascii_digit())
        .unwrap_or(s.len());
    s[..digits_end].parse::<u16>().ok()
}

#[cfg(test)]
mod tests {
    #[cfg(feature = "serde")]
    use super::*;
    #[cfg(feature = "serde")]
    use std::{string::String, vec::Vec};

    #[cfg(feature = "serde")]
    #[derive(serde::Deserialize)]
    struct TestCase {
        user_agent: String,
        #[serde(flatten)]
        expected: serde_json::Value,
    }

    #[cfg(feature = "serde")]
    #[test]
    fn test_parse_user_agent_cases() {
        let cases: Vec<TestCase> =
            serde_json::from_str(include_str!("../../../parsed_user_agent_test_cases.json"))
                .unwrap();
        assert!(!cases.is_empty());

        for case in cases {
            let actual = serde_json::to_value(parse(&case.user_agent)).unwrap();
            assert_json_diff::assert_json_eq!(actual, case.expected);
        }
    }
}
