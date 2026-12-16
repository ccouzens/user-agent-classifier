use super::{
    Browser, BrowserName, Platform, PlatformName,
    browser::{
        BrowserCandidate, BrowserPrecedence, set_browser_candidate, set_browser_candidate_if_higher,
    },
    parse::{parse_prefixed_browser, parse_version},
    ua_slice::{
        SplitAscii, SplitWhitespace, UaSlice, contains_ascii_whitespace, trim_ascii_whitespace,
    },
};

#[derive(Debug, Default, Clone, Copy)]
pub(super) struct CommentInfo<S> {
    pub is_mobile: bool,
    pub is_webview: bool,
    pub is_bot: bool,
    pub trident: Option<(u16, u16, u16)>,
    pub rv: Option<(u16, u16, u16)>,
    pub platform: Option<Platform>,
    pub browser: Option<BrowserCandidate<S>>,
}

pub(super) fn parse_comment<S: UaSlice>(comment: S) -> CommentInfo<S> {
    let mut info = CommentInfo::default();
    let mut segments = SplitAscii::new(comment, b';')
        .map(trim_ascii_whitespace)
        .peekable();
    let mut first_segment: Option<S> = None;

    while let Some(segment) = segments.next() {
        if first_segment.is_none() {
            first_segment = Some(segment);
        }
        match segment.as_bytes() {
            b"Mobile" => info.is_mobile = true,
            b"wv" => info.is_webview = true,
            b"SteamChatURLLookup" => {
                info.is_bot = true;
                set_browser_candidate(
                    &mut info.browser,
                    Browser {
                        name: BrowserName::Sliced(segment),
                        version: None,
                    },
                    BrowserPrecedence::Bot,
                );
            }
            _ if segment.as_bytes().starts_with(b"Valve Steam ") => {
                let name = segment
                    .split_once_ascii(b'/')
                    .map_or(segment, |(before_slash, _)| before_slash);
                let name = name
                    .split_once_ascii(b'[')
                    .map_or(name, |(before_bracket, _)| {
                        trim_ascii_whitespace(before_bracket)
                    });
                set_browser_candidate(
                    &mut info.browser,
                    Browser {
                        name: BrowserName::Sliced(name),
                        version: None,
                    },
                    BrowserPrecedence::Specific,
                );
            }
            b"K" if matches!(
                info.platform,
                Some(Platform {
                    name: PlatformName::Android,
                    version: Some((10, 0, 0)),
                    ..
                })
            ) =>
            {
                info.platform = Some(Platform {
                    name: PlatformName::Android,
                    version: Some((10, 0, 0)),
                    is_version_frozen: true,
                });
            }
            b"compatible" => {
                if let Some(&next) = segments.peek() {
                    if let Some(ver) = next.strip_ascii_prefix("MSIE ") {
                        set_browser_candidate(
                            &mut info.browser,
                            Browser {
                                name: BrowserName::MSIE,
                                version: parse_version(ver.as_bytes()),
                            },
                            BrowserPrecedence::Specific,
                        );
                    } else if next.as_bytes() == b"MSIE" {
                        set_browser_candidate(
                            &mut info.browser,
                            Browser {
                                name: BrowserName::MSIE,
                                version: None,
                            },
                            BrowserPrecedence::Specific,
                        );
                    } else if next.as_bytes() == b"ms-office" {
                    } else {
                        info.is_bot = true;
                        if let Some(browser) = parse_comment_browser(next)
                            && browser.name.as_bytes() != b"Mozilla"
                        {
                            set_browser_candidate(
                                &mut info.browser,
                                browser,
                                BrowserPrecedence::Bot,
                            );
                        }
                    }
                }
            }
            _ if let Some(browser) = parse_prefixed_browser(
                segment,
                &[
                    "Microsoft Outlook",
                    "Microsoft Excel",
                    "Microsoft Word",
                    "Microsoft PowerPoint",
                ],
            ) =>
            {
                set_browser_candidate(&mut info.browser, browser, BrowserPrecedence::Specific);
            }
            _ if let Some((name, after)) = segment.split_at_checked("MSOffice".len())
                && name.as_bytes() == b"MSOffice"
                && let Some(ver) = after.strip_ascii_prefix(" ") =>
            {
                set_browser_candidate(
                    &mut info.browser,
                    Browser {
                        name: BrowserName::Sliced(name),
                        version: parse_version(ver.as_bytes()),
                    },
                    BrowserPrecedence::Fallback,
                );
            }
            _ if let Some(ver) = segment.strip_ascii_prefix("Trident/") => {
                if let Some(parsed) = parse_version(ver.as_bytes()) {
                    info.trident = Some(parsed);
                }
            }
            _ if let Some(ver) = segment.strip_ascii_prefix("rv:") => {
                if let Some(parsed) = parse_version(ver.as_bytes()) {
                    info.rv = Some(parsed);
                }
            }
            _ if segment.as_bytes().starts_with(b"+http://")
                || segment.as_bytes().starts_with(b"+https://") =>
            {
                info.is_bot = true;
                if let Some(first) = first_segment
                    && !first.as_bytes().starts_with(b"+http://")
                    && !first.as_bytes().starts_with(b"+https://")
                    && !first.as_bytes().starts_with(b"http://")
                    && !first.as_bytes().starts_with(b"https://")
                    && let Some(browser) = parse_comment_browser(first)
                {
                    set_browser_candidate_if_higher(
                        &mut info.browser,
                        browser,
                        BrowserPrecedence::Bot,
                    );
                }
            }
            _ if let Some(via) = segment.strip_ascii_prefix("via ") => {
                info.is_bot = true;
                if let Some(name) = SplitWhitespace::new(via).last() {
                    set_browser_candidate(
                        &mut info.browser,
                        Browser {
                            name: BrowserName::Sliced(name),
                            version: None,
                        },
                        BrowserPrecedence::Bot,
                    );
                }
            }
            _ if let Some(browser) = parse_comment_at_browser(segment) => {
                set_browser_candidate(&mut info.browser, browser, BrowserPrecedence::Specific);
            }
            _ => {
                if let Some(platform) = Platform::parse_segment(segment, info.platform) {
                    info.platform = Some(platform);
                }
            }
        }
    }

    info
}

fn parse_comment_browser<S: UaSlice>(segment: S) -> Option<Browser<S>> {
    let token = SplitWhitespace::new(segment).next()?;
    let (name, version) = token
        .split_once_ascii(b'/')
        .map_or((token, None), |(n, v)| (n, parse_version(v.as_bytes())));
    Some(Browser {
        name: BrowserName::Sliced(name),
        version,
    })
}

fn parse_comment_at_browser<S: UaSlice>(segment: S) -> Option<Browser<S>> {
    let (name, rest) = segment.split_once_ascii(b' ')?;
    let (tag, version_str) = rest.split_once_ascii(b'@')?;
    if name.as_bytes().is_empty()
        || tag.as_bytes().is_empty()
        || contains_ascii_whitespace(version_str)
    {
        return None;
    }
    let version = parse_version(version_str.as_bytes())?;
    Some(Browser {
        name: BrowserName::Sliced(name),
        version: Some(version),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    impl PartialEq for CommentInfo<&str> {
        fn eq(&self, other: &Self) -> bool {
            self.is_mobile == other.is_mobile
                && self.is_webview == other.is_webview
                && self.is_bot == other.is_bot
                && self.trident == other.trident
                && self.rv == other.rv
                && self.platform == other.platform
                && self
                    .browser
                    .as_ref()
                    .map(|b| (b.browser.name.as_bytes(), b.browser.version, b.precedence))
                    == other
                        .browser
                        .as_ref()
                        .map(|b| (b.browser.name.as_bytes(), b.browser.version, b.precedence))
        }
    }

    #[test]
    fn test_parse_android_webview_comment() {
        assert_eq!(
            parse_comment("Linux; Android 11; moto g(7) power Build/QPO30.52-29; wv"),
            CommentInfo {
                is_webview: true,
                platform: Some(Platform {
                    name: PlatformName::Android,
                    version: Some((11, 0, 0)),
                    is_version_frozen: false,
                }),
                ..Default::default()
            }
        );
    }

    #[test]
    fn test_parse_compatible_bot_comment() {
        assert_eq!(
            parse_comment("compatible; Googlebot/2.1; +http://www.google.com/bot.html"),
            CommentInfo {
                is_bot: true,
                browser: Some(BrowserCandidate::new(
                    Browser {
                        name: BrowserName::Sliced("Googlebot"),
                        version: Some((2, 1, 0)),
                    },
                    BrowserPrecedence::Bot,
                )),
                ..Default::default()
            }
        );
    }

    #[test]
    fn test_parse_ie_outlook_comment() {
        assert_eq!(
            parse_comment(
                "compatible; MSIE 7.0; Windows NT 10.0; WOW64; Trident/7.0; Microsoft Outlook 16.0.4266"
            ),
            CommentInfo {
                trident: Some((7, 0, 0)),
                platform: Some(Platform {
                    name: PlatformName::Windows,
                    version: Some((10, 0, 0)),
                    is_version_frozen: true,
                }),
                browser: Some(BrowserCandidate::new(
                    Browser {
                        name: BrowserName::Sliced("Microsoft Outlook"),
                        version: Some((16, 0, 4266)),
                    },
                    BrowserPrecedence::Specific,
                )),
                ..Default::default()
            }
        );
    }

    #[test]
    fn test_parse_via_proxy_comment() {
        assert_eq!(
            parse_comment("Macintosh; Intel Mac OS X 10_15_7; via ExampleProxy"),
            CommentInfo {
                is_bot: true,
                platform: Some(Platform {
                    name: PlatformName::Macintosh,
                    version: Some((10, 15, 7)),
                    is_version_frozen: true,
                }),
                browser: Some(BrowserCandidate::new(
                    Browser {
                        name: BrowserName::Sliced("ExampleProxy"),
                        version: None,
                    },
                    BrowserPrecedence::Bot,
                )),
                ..Default::default()
            }
        );
    }

    #[test]
    fn test_parse_comment_at_browser() {
        assert_eq!(
            parse_comment("iPhone; CPU iPhone OS 18_0 like Mac OS X; Mobile; MyApp build@1.2.3"),
            CommentInfo {
                is_mobile: true,
                platform: Some(Platform {
                    name: PlatformName::IPhone,
                    version: Some((18, 0, 0)),
                    is_version_frozen: false,
                }),
                browser: Some(BrowserCandidate::new(
                    Browser {
                        name: BrowserName::Sliced("MyApp"),
                        version: Some((1, 2, 3)),
                    },
                    BrowserPrecedence::Specific,
                )),
                ..Default::default()
            }
        );
    }

    #[test]
    fn test_parse_compatible_does_not_swallow_next_segment() {
        assert_eq!(
            parse_comment("compatible; Windows NT 10.0; Trident/7.0"),
            CommentInfo {
                is_bot: true,
                trident: Some((7, 0, 0)),
                platform: Some(Platform {
                    name: PlatformName::Windows,
                    version: Some((10, 0, 0)),
                    is_version_frozen: true,
                }),
                browser: Some(BrowserCandidate::new(
                    Browser {
                        name: BrowserName::Sliced("Windows"),
                        version: None,
                    },
                    BrowserPrecedence::Bot,
                )),
                ..Default::default()
            }
        );
    }
}
