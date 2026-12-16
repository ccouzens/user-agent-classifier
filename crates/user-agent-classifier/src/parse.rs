use super::{
    Browser, BrowserName, Classification, Engine, EngineName, Platform, PlatformName,
    browser::{
        BrowserCandidate, BrowserPrecedence, set_browser_candidate, set_browser_candidate_if_higher,
    },
    comment::parse_comment,
    tokenizer::{Tokenizer, UaToken},
    ua_slice::{SplitAscii, UaSlice},
};

/**
Parses a `User-Agent` header string in a single pass without heap allocations
or regular expressions, returning a [`Classification`] with `browser.name`
borrowed from `ua`.

Accepts `&str` or `&[u8]`.

Note that `browser.name` is unbounded; do not use it directly as a
high-cardinality metric label without an allowlist or cap.

# Examples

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
*/
pub fn parse<S: UaSlice>(ua: S) -> Classification<S> {
    if let Some(browser) = parse_microsoft_office_ua(ua) {
        return Classification {
            is_mobile: false,
            is_webview: false,
            is_bot: false,
            platform: None,
            engine: None,
            browser: Some(browser),
        };
    }

    let mut platform: Option<Platform> = None;
    let mut is_mobile = false;
    let mut is_bot = false;
    let mut saw_wv = false;

    let mut firefox: Option<Browser<S>> = None;
    let mut chrome: Option<Browser<S>> = None;
    let mut explicit_engine: Option<Engine> = None;
    let mut trident = None;
    let mut rv = None;
    let mut has_gecko = false;
    let mut version = None;
    let mut safari_name = None;
    let mut has_apple_webkit = false;
    let mut browser_candidate: Option<BrowserCandidate<S>> = None;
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
                if let Some(major) = info.rv {
                    rv = Some(major);
                }
                if let Some(parsed_platform) = info.platform
                    && matches!(
                        platform,
                        None | Some(Platform {
                            name: PlatformName::Linux,
                            ..
                        })
                    )
                {
                    platform = Some(parsed_platform);
                }
                if let Some(candidate) = info.browser {
                    set_browser_candidate(
                        &mut browser_candidate,
                        candidate.browser,
                        candidate.precedence,
                    );
                }
            }
            UaToken::NameSepNumber { name, number } => {
                let parsed = parse_version(number.as_bytes());
                let browser = Browser {
                    name: BrowserName::Sliced(name),
                    version: parsed,
                };
                let mut set_specific = false;
                match name.as_bytes() {
                    b"AppId" | b"AppVersion" | b"CFNetwork" | b"Darwin" | b"Electron" | b"FBNV"
                    | b"JsSdk" | b"Mozilla" | b"NV" | b"NW" | b"NetType" | b"SA" | b"SAPublic"
                    | b"Spark" | b"TA" | b"WebView" | b"app_version" | b"denylistedbackend"
                    | b"isDarkMode" => {}
                    b"Gecko" => has_gecko = true,
                    b"AppleWebKit" => has_apple_webkit = true,
                    b"Mobile" => is_mobile = true,
                    b"Version" => version = parsed,
                    b"Safari" => safari_name = Some(name),
                    b"Chrome" => chrome = parsed.map(|_| browser),
                    b"Firefox" => firefox = parsed.map(|_| browser),
                    b"GoogleMessages" => set_browser_candidate(
                        &mut browser_candidate,
                        browser,
                        BrowserPrecedence::Bot,
                    ),
                    b"OculusBrowser" => {
                        set_specific = browser_candidate
                            .as_ref()
                            .is_none_or(|c| c.browser.name.as_bytes() != b"PicoBrowser");
                    }
                    b"HeadlessChrome" => {
                        is_bot = true;
                        chrome = parsed.map(|_| browser);
                        set_specific = true;
                    }
                    b"Ladybird" => {
                        explicit_engine = Some(Engine {
                            name: EngineName::Ladybird,
                            version: parsed,
                        });
                        set_specific = true;
                    }
                    b"Servo" => {
                        explicit_engine = Some(Engine {
                            name: EngineName::Servo,
                            version: parsed,
                        });
                        set_specific = true;
                    }
                    b"Edge" => {
                        if let Some(version) = parsed.filter(|&(major, _, _)| major <= 18) {
                            explicit_engine = Some(Engine {
                                name: EngineName::EdgeHTML,
                                version: Some(version),
                            });
                        }
                        set_specific = true;
                    }
                    b"facebookexternalhit" => {
                        saw_facebookexternalhit = true;
                        set_specific = true;
                    }
                    b"Twitterbot" => {
                        saw_twitterbot = true;
                        set_specific = true;
                    }
                    _ => set_specific = true,
                }
                if set_specific {
                    if is_bot_name(name.as_bytes()) {
                        is_bot = true;
                    }
                    set_browser_candidate(
                        &mut browser_candidate,
                        browser,
                        BrowserPrecedence::Specific,
                    );
                }
            }
            UaToken::SquareBrackets(content) => {
                let mut is_facebook = false;
                let mut fb_version = None;
                for entry in SplitAscii::new(content, b';') {
                    if let Some((key, val)) = entry.split_once_ascii(b'/') {
                        match key.as_bytes() {
                            b"FBAN" | b"FB_IAB" => is_facebook = true,
                            b"FBAV" => {
                                is_facebook = true;
                                fb_version = parse_version(val.as_bytes());
                            }
                            _ => {}
                        }
                    }
                }
                if is_facebook {
                    saw_wv = true;
                    set_browser_candidate(
                        &mut browser_candidate,
                        Browser {
                            name: BrowserName::Facebook,
                            version: fb_version,
                        },
                        BrowserPrecedence::Specific,
                    );
                } else if !content.as_bytes().contains(&b';')
                    && let Some((name, val)) = content.split_once_ascii(b'/')
                    && !name.as_bytes().is_empty()
                {
                    if let Some(ver) = parse_version(val.as_bytes()) {
                        if is_bot_name(name.as_bytes()) {
                            is_bot = true;
                        }
                        set_browser_candidate(
                            &mut browser_candidate,
                            Browser {
                                name: BrowserName::Sliced(name),
                                version: Some(ver),
                            },
                            BrowserPrecedence::Specific,
                        );
                    } else if matches!(val.as_bytes(), b"Android" | b"iOS") {
                        set_browser_candidate(
                            &mut browser_candidate,
                            Browser {
                                name: BrowserName::Sliced(name),
                                version: None,
                            },
                            BrowserPrecedence::Specific,
                        );
                    }
                }
            }
            UaToken::Other(word) => match word.as_bytes() {
                b"Mobile" => is_mobile = true,
                b"Mozilla" | b"Gecko" | b"AppleWebKit" | b"Version" | b"Safari" | b"Chrome"
                | b"Firefox" | b"like" => {}
                b"compatible" => {
                    is_bot = true;
                    match tokens.next() {
                        Some(UaToken::NameSepNumber { name, number }) => {
                            set_browser_candidate(
                                &mut browser_candidate,
                                Browser {
                                    name: BrowserName::Sliced(name),
                                    version: parse_version(number.as_bytes()),
                                },
                                BrowserPrecedence::Bot,
                            );
                        }
                        Some(UaToken::Other(name)) => {
                            set_browser_candidate(
                                &mut browser_candidate,
                                Browser {
                                    name: BrowserName::Sliced(name),
                                    version: None,
                                },
                                BrowserPrecedence::Bot,
                            );
                        }
                        _ => {}
                    }
                }
                _ => {
                    if word.as_bytes() == b"Facebot" {
                        saw_facebot = true;
                    } else if word.as_bytes().starts_with(b"BytedanceWebview/") {
                        if browser_candidate.as_ref().is_none_or(|c| {
                            !matches!(
                                c.browser.name.as_bytes(),
                                b"musical_ly" | b"aweme" | b"trill"
                            )
                        }) {
                            set_browser_candidate(
                                &mut browser_candidate,
                                Browser {
                                    name: BrowserName::BytedanceWebview,
                                    version: None,
                                },
                                BrowserPrecedence::Specific,
                            );
                        }
                    } else if let Some((name, ver_str)) = word
                        .strip_ascii_prefix("musical_ly_")
                        .and_then(|rest| {
                            word.split_at_checked("musical_ly".len())
                                .map(|(n, _)| (n, rest))
                        })
                        .or_else(|| {
                            word.strip_ascii_prefix("aweme_").and_then(|rest| {
                                word.split_at_checked("aweme".len()).map(|(n, _)| (n, rest))
                            })
                        })
                        .or_else(|| {
                            word.strip_ascii_prefix("trill_").and_then(|rest| {
                                word.split_at_checked("trill".len()).map(|(n, _)| (n, rest))
                            })
                        })
                    {
                        let ver = parse_version(ver_str.as_bytes());
                        set_browser_candidate(
                            &mut browser_candidate,
                            Browser {
                                name: BrowserName::Sliced(name),
                                version: ver,
                            },
                            BrowserPrecedence::Specific,
                        );
                    }
                    if word
                        .as_bytes()
                        .iter()
                        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
                    {
                        if is_bot_name(word.as_bytes()) {
                            is_bot = true;
                        }
                        set_browser_candidate_if_higher(
                            &mut browser_candidate,
                            Browser {
                                name: BrowserName::Sliced(word),
                                version: None,
                            },
                            BrowserPrecedence::Fallback,
                        );
                    }
                }
            },
        }
    }

    let is_apple_platform = matches!(
        platform,
        Some(Platform {
            name: PlatformName::IPhone | PlatformName::IPad | PlatformName::Macintosh,
            ..
        })
    );

    // Apple's iMessage / LinkPresentation sends a composite UA masquerading as
    // Facebook and Twitter crawlers so sites serve Open Graph metadata.
    if saw_facebookexternalhit && saw_facebot && saw_twitterbot {
        set_browser_candidate_if_higher(
            &mut browser_candidate,
            Browser {
                name: BrowserName::LinkPresentation,
                version: None,
            },
            BrowserPrecedence::Bot,
        );
    }

    let browser = browser_candidate
        .map(|c| c.browser)
        .or(firefox)
        .or(chrome)
        .or_else(|| {
            safari_name
                .zip(version)
                .filter(|_| is_apple_platform)
                .map(|(name, ver)| Browser {
                    name: BrowserName::Sliced(name),
                    version: Some(ver),
                })
        })
        .or_else(|| {
            (has_apple_webkit && is_apple_platform).then_some(Browser {
                name: BrowserName::WKWebView,
                version: None,
            })
        })
        .or_else(|| {
            trident
                .filter(|&(major, _, _)| major >= 7)
                .map(|_| Browser {
                    name: BrowserName::MSIE,
                    version: rv,
                })
        });

    if matches!(
        browser,
        Some(Browser {
            name: BrowserName::MSIE,
            ..
        })
    ) {
        is_bot = true;
    }

    let engine = if let Some(engine) = explicit_engine {
        Some(engine)
    } else if let Some(Browser {
        version: Some(version),
        ..
    }) = chrome
    {
        Some(Engine {
            name: EngineName::Blink,
            version: Some(version),
        })
    } else if let Some(Browser {
        version: Some(version),
        ..
    }) = firefox
    {
        Some(Engine {
            name: EngineName::Gecko,
            version: Some(version),
        })
    } else if has_gecko && let Some(version) = rv {
        Some(Engine {
            name: EngineName::Gecko,
            version: Some(version),
        })
    } else if has_apple_webkit {
        Some(Engine {
            name: EngineName::WebKit,
            version: if !is_apple_platform && version == Some((4, 0, 0)) {
                None
            } else {
                version
            },
        })
    } else {
        trident.map(|version| Engine {
            name: EngineName::Trident,
            version: Some(version),
        })
    };

    let is_webview = !is_bot
        && ((matches!(
            platform,
            Some(Platform {
                name: PlatformName::Android,
                ..
            })
        ) && (saw_wv
            || (matches!(
                engine,
                Some(Engine {
                    name: EngineName::Blink,
                    ..
                })
            ) && version == Some((4, 0, 0)))))
            || (matches!(
                engine,
                Some(Engine {
                    name: EngineName::WebKit,
                    ..
                })
            ) && is_apple_platform
                && browser
                    .as_ref()
                    .is_none_or(|b| b.name.as_bytes() != b"Safari")));

    Classification {
        is_mobile,
        is_webview,
        is_bot,
        platform,
        engine,
        browser,
    }
}

fn parse_microsoft_office_ua<S: UaSlice>(ua: S) -> Option<Browser<S>> {
    if ua.as_bytes() == b"Microsoft Office Protocol Discovery" {
        return Some(Browser {
            name: BrowserName::Sliced(ua),
            version: None,
        });
    }
    parse_prefixed_browser(
        ua,
        &[
            "Microsoft Office Outlook",
            "Microsoft Office PowerPoint",
            "Microsoft Office Word",
        ],
    )
}

pub(super) fn parse_prefixed_browser<S: UaSlice>(
    input: S,
    prefixes: &[&str],
) -> Option<Browser<S>> {
    for prefix in prefixes {
        if let Some((name, after)) = input.split_at_checked(prefix.len())
            && name.as_bytes() == prefix.as_bytes()
            && let Some(ver) = after.strip_ascii_prefix(" ")
        {
            return Some(Browser {
                name: BrowserName::Sliced(name),
                version: parse_version(ver.as_bytes()),
            });
        }
    }
    None
}

fn is_bot_name(name: &[u8]) -> bool {
    matches!(
        name,
        b"Apache-HttpClient"
            | b"Chrome-Lighthouse"
            | b"GoogleOther"
            | b"Go-http-client"
            | b"Java"
            | b"PostmanRuntime"
            | b"Scrapy"
            | b"Wget"
            | b"WhatsApp"
            | b"axios"
            | b"curl"
            | b"node-fetch"
            | b"okhttp"
            | b"outbrain"
            | b"undici"
    ) || name.starts_with(b"meta-")
        || name.starts_with(b"python-")
        || name.windows(4).any(|w| matches!(w, b"bot-" | b"Bot-"))
        || [
            b"bot".as_slice(),
            b"Bot",
            b"spider",
            b"Spider",
            b"crawler",
            b"Crawler",
            b"proxy",
            b"Proxy",
        ]
        .iter()
        .any(|suffix| name.ends_with(suffix))
}

pub(super) fn parse_version(version: &[u8]) -> Option<(u16, u16, u16)> {
    let version = version
        .strip_prefix(b"v")
        .or_else(|| version.strip_prefix(b"V"))
        .unwrap_or(version);
    let mut parts = version.split(|&b| b == b'.');
    let major = parse_leading_u16(parts.next()?)?;
    let minor = parts.next().and_then(parse_leading_u16).unwrap_or(0);
    let patch = parts.next().and_then(parse_leading_u16).unwrap_or(0);
    Some((major, minor, patch))
}

pub(super) fn parse_leading_u16(bytes: &[u8]) -> Option<u16> {
    let mut value: u16 = 0;
    let mut has_digits = false;
    for &b in bytes {
        if !b.is_ascii_digit() {
            break;
        }
        has_digits = true;
        value = value
            .checked_mul(10)?
            .checked_add(u16::from(b.saturating_sub(b'0')))?;
    }
    has_digits.then_some(value)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[cfg(feature = "serde")]
    use std::{string::String, vec::Vec};

    #[cfg(feature = "serde")]
    #[derive(serde::Deserialize)]
    struct TestCase {
        user_agent: String,
        #[serde(default)]
        is_mobile: bool,
        #[serde(default)]
        is_webview: bool,
        #[serde(default)]
        is_bot: bool,
        platform: Option<String>,
        platform_version: Option<serde_json::Value>,
        #[serde(default)]
        is_platform_version_frozen: bool,
        engine: Option<String>,
        engine_version: Option<serde_json::Value>,
        browser: Option<String>,
        browser_version: Option<serde_json::Value>,
    }

    #[cfg(feature = "serde")]
    #[test]
    fn test_parse_user_agent_cases() {
        let cases: Vec<TestCase> =
            serde_json::from_str(include_str!("../../../parsed_user_agent_test_cases.json"))
                .unwrap();
        assert!(!cases.is_empty());

        for case in cases {
            let actual = serde_json::to_value(parse(case.user_agent.as_str())).unwrap();
            let expected = serde_json::json!({
                "is_mobile": case.is_mobile,
                "is_webview": case.is_webview,
                "is_bot": case.is_bot,
                "platform": case.platform.map(|name| serde_json::json!({
                    "name": name,
                    "version": case.platform_version,
                    "is_version_frozen": case.is_platform_version_frozen,
                })),
                "engine": case.engine.map(|name| serde_json::json!({
                    "name": name,
                    "version": case.engine_version,
                })),
                "browser": case.browser.map(|name| serde_json::json!({
                    "name": name,
                    "version": case.browser_version,
                })),
            });
            assert_json_diff::assert_json_eq!(actual, expected);

            let bytes_parsed = parse(case.user_agent.as_bytes());
            assert_eq!(
                bytes_parsed.is_mobile,
                parse(case.user_agent.as_str()).is_mobile
            );
            assert_eq!(
                bytes_parsed.is_webview,
                parse(case.user_agent.as_str()).is_webview
            );
            assert_eq!(bytes_parsed.is_bot, parse(case.user_agent.as_str()).is_bot);
            assert_eq!(
                bytes_parsed.platform,
                parse(case.user_agent.as_str()).platform
            );
            assert_eq!(bytes_parsed.engine, parse(case.user_agent.as_str()).engine);
            assert_eq!(
                bytes_parsed
                    .browser
                    .as_ref()
                    .map(|b| (b.name.as_bytes(), b.version)),
                parse(case.user_agent.as_str())
                    .browser
                    .as_ref()
                    .map(|b| (b.name.as_bytes(), b.version))
            );
        }
    }

    #[test]
    fn test_parse_bytes() {
        let ua_bytes = b"Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
        let from_slice = crate::parse(&ua_bytes[..]);

        assert!(matches!(
            from_slice,
            Classification {
                is_mobile: true,
                platform: Some(Platform {
                    name: PlatformName::IPhone,
                    version: Some((27, 2, 0)),
                    is_version_frozen: false,
                    ..
                }),
                browser: Some(Browser {
                    name: BrowserName::Sliced(b"Safari"),
                    ..
                }),
                ..
            }
        ));
    }
}
