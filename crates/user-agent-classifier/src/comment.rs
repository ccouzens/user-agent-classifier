use super::{
    Browser, BrowserName, ReportedPlatform, ReportedPlatformName,
    parse::parse_version,
    ua_slice::{
        SplitAscii, SplitWhitespace, UaSlice, contains_ascii_whitespace, trim_ascii_whitespace,
    },
};

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub(super) struct CommentInfo<S> {
    pub is_mobile: bool,
    pub is_webview: bool,
    pub is_bot: bool,
    pub trident: Option<u16>,
    pub rv: Option<u16>,
    pub reported_platform: Option<ReportedPlatform>,
    pub specific_browser: Option<Browser<S>>,
    pub bot_browser: Option<Browser<S>>,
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
                info.bot_browser = Some(Browser {
                    name: BrowserName::Sliced(segment),
                    version: None,
                });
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
                info.specific_browser = Some(Browser {
                    name: BrowserName::Sliced(name),
                    version: None,
                });
            }
            b"K" if matches!(
                info.reported_platform,
                Some(ReportedPlatform {
                    name: ReportedPlatformName::Android,
                    version: Some((10, 0, 0))
                })
            ) =>
            {
                info.reported_platform = Some(ReportedPlatform {
                    name: ReportedPlatformName::Android,
                    version: None,
                });
            }
            b"compatible" => {
                if let Some(&next) = segments.peek() {
                    if let Some(ver) = next.strip_ascii_prefix("MSIE ") {
                        info.specific_browser = Some(Browser {
                            name: BrowserName::MSIE,
                            version: parse_version(ver.as_bytes()),
                        });
                    } else if next.as_bytes() == b"MSIE" {
                        info.specific_browser = Some(Browser {
                            name: BrowserName::MSIE,
                            version: None,
                        });
                    } else if next.as_bytes() == b"ms-office" {
                    } else {
                        info.is_bot = true;
                        if let Some(browser) = parse_comment_browser(next)
                            && browser.name.as_bytes() != b"Mozilla"
                        {
                            info.bot_browser = Some(browser);
                        }
                    }
                }
            }
            _ if let Some(ver) = segment.strip_ascii_prefix("Microsoft Outlook ") => {
                info.specific_browser = Some(Browser {
                    name: BrowserName::MicrosoftOutlook,
                    version: parse_version(ver.as_bytes()),
                });
            }
            _ if let Some(ver) = segment.strip_ascii_prefix("MSOffice ") => {
                if info.specific_browser.is_none() {
                    info.specific_browser = Some(Browser {
                        name: BrowserName::MSOffice,
                        version: parse_version(ver.as_bytes()),
                    });
                }
            }
            _ if let Some(ver) = segment.strip_ascii_prefix("Trident/") => {
                if let Some((major, _, _)) = parse_version(ver.as_bytes()) {
                    info.trident = Some(major);
                }
            }
            _ if let Some(ver) = segment.strip_ascii_prefix("rv:") => {
                if let Some((major, _, _)) = parse_version(ver.as_bytes()) {
                    info.rv = Some(major);
                }
            }
            _ if segment.as_bytes().starts_with(b"+http://")
                || segment.as_bytes().starts_with(b"+https://") =>
            {
                info.is_bot = true;
                if info.bot_browser.is_none()
                    && let Some(first) = first_segment
                    && !first.as_bytes().starts_with(b"+http://")
                    && !first.as_bytes().starts_with(b"+https://")
                    && !first.as_bytes().starts_with(b"http://")
                    && !first.as_bytes().starts_with(b"https://")
                {
                    info.bot_browser = parse_comment_browser(first);
                }
            }
            _ if let Some(via) = segment.strip_ascii_prefix("via ") => {
                info.is_bot = true;
                if let Some(name) = SplitWhitespace::new(via).last() {
                    info.bot_browser = Some(Browser {
                        name: BrowserName::Sliced(name),
                        version: None,
                    });
                }
            }
            _ if let Some(browser) = parse_comment_at_browser(segment) => {
                info.specific_browser = Some(browser);
            }
            _ => {
                if let Some(platform) =
                    ReportedPlatform::parse_segment(segment, info.reported_platform)
                {
                    info.reported_platform = Some(platform);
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

    #[test]
    fn test_parse_android_webview_comment() {
        assert_eq!(
            parse_comment("Linux; Android 11; moto g(7) power Build/QPO30.52-29; wv"),
            CommentInfo {
                is_webview: true,
                reported_platform: Some(ReportedPlatform {
                    name: ReportedPlatformName::Android,
                    version: Some((11, 0, 0)),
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
                bot_browser: Some(Browser {
                    name: BrowserName::Sliced("Googlebot"),
                    version: Some((2, 1, 0)),
                }),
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
                trident: Some(7),
                reported_platform: Some(ReportedPlatform {
                    name: ReportedPlatformName::Windows,
                    version: None,
                }),
                specific_browser: Some(Browser {
                    name: BrowserName::MicrosoftOutlook,
                    version: Some((16, 0, 4266)),
                }),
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
                reported_platform: Some(ReportedPlatform {
                    name: ReportedPlatformName::Macintosh,
                    version: None,
                }),
                bot_browser: Some(Browser {
                    name: BrowserName::Sliced("ExampleProxy"),
                    version: None,
                }),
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
                reported_platform: Some(ReportedPlatform {
                    name: ReportedPlatformName::IPhone,
                    version: Some((18, 0, 0)),
                }),
                specific_browser: Some(Browser {
                    name: BrowserName::Sliced("MyApp"),
                    version: Some((1, 2, 3)),
                }),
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
                trident: Some(7),
                reported_platform: Some(ReportedPlatform {
                    name: ReportedPlatformName::Windows,
                    version: None,
                }),
                bot_browser: Some(Browser {
                    name: BrowserName::Sliced("Windows"),
                    version: None,
                }),
                ..Default::default()
            }
        );
    }
}
