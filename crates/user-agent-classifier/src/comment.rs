use super::{
    Browser, ReportedPlatform,
    parse::{parse_version, parse_version_3},
};

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub(super) struct CommentInfo<'a> {
    pub is_mobile: bool,
    pub is_webview: bool,
    pub is_bot: bool,
    pub trident: Option<u16>,
    pub gecko_rv: Option<u16>,
    pub reported_platform: Option<ReportedPlatform>,
    pub specific_browser: Option<Browser<'a>>,
    pub bot_browser: Option<Browser<'a>>,
}

pub(super) fn parse_comment(comment: &str) -> CommentInfo<'_> {
    let mut info = CommentInfo::default();
    let mut segments = comment.split(';').map(str::trim).peekable();
    let mut first_segment = None;

    while let Some(segment) = segments.next() {
        if first_segment.is_none() {
            first_segment = Some(segment);
        }
        match segment {
            "Mobile" => info.is_mobile = true,
            "wv" => info.is_webview = true,
            "K" if matches!(
                info.reported_platform,
                Some(ReportedPlatform::Android {
                    version: Some((10, 0, 0))
                })
            ) =>
            {
                info.reported_platform = Some(ReportedPlatform::Android { version: None });
            }
            "compatible" => {
                if let Some(&next) = segments.peek() {
                    if let Some(ver) = next.strip_prefix("MSIE ") {
                        info.specific_browser = Some(Browser {
                            name: "MSIE",
                            version: parse_version_3(ver),
                        });
                    } else if next == "MSIE" {
                        info.specific_browser = Some(Browser {
                            name: "MSIE",
                            version: None,
                        });
                    } else if next == "ms-office" {
                    } else {
                        info.is_bot = true;
                        if let Some(browser) = parse_comment_browser(next)
                            && browser.name != "Mozilla"
                        {
                            info.bot_browser = Some(browser);
                        }
                    }
                }
            }
            _ if let Some(ver) = segment.strip_prefix("Microsoft Outlook ") => {
                info.specific_browser = Some(Browser {
                    name: "Microsoft Outlook",
                    version: parse_version_3(ver),
                });
            }
            _ if let Some(ver) = segment.strip_prefix("MSOffice ") => {
                if info.specific_browser.is_none() {
                    info.specific_browser = Some(Browser {
                        name: "MSOffice",
                        version: parse_version_3(ver),
                    });
                }
            }
            _ if let Some(ver) = segment.strip_prefix("Trident/") => {
                if let Some((major, _)) = parse_version(ver) {
                    info.trident = Some(major);
                }
            }
            _ if let Some(ver) = segment.strip_prefix("rv:") => {
                if let Some((major, _)) = parse_version(ver) {
                    info.gecko_rv = Some(major);
                }
            }
            _ if segment.starts_with("+http://") || segment.starts_with("+https://") => {
                info.is_bot = true;
                if info.bot_browser.is_none()
                    && let Some(first) = first_segment
                    && !first.starts_with("+http://")
                    && !first.starts_with("+https://")
                    && !first.starts_with("http://")
                    && !first.starts_with("https://")
                {
                    info.bot_browser = parse_comment_browser(first);
                }
            }
            _ if let Some(via) = segment.strip_prefix("via ") => {
                info.is_bot = true;
                if let Some(name) = via.split_whitespace().last() {
                    info.bot_browser = Some(Browser {
                        name,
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

fn parse_comment_browser(segment: &str) -> Option<Browser<'_>> {
    let token = segment.split_whitespace().next()?;
    let (name, version) = token
        .split_once('/')
        .map_or((token, None), |(n, v)| (n, parse_version_3(v)));
    Some(Browser { name, version })
}

fn parse_comment_at_browser(segment: &str) -> Option<Browser<'_>> {
    let (name, rest) = segment.split_once(' ')?;
    let (tag, version_str) = rest.split_once('@')?;
    if name.is_empty() || tag.is_empty() || version_str.contains(char::is_whitespace) {
        return None;
    }
    let version = parse_version_3(version_str)?;
    Some(Browser {
        name,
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
                reported_platform: Some(ReportedPlatform::Android {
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
                    name: "Googlebot",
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
                reported_platform: Some(ReportedPlatform::Windows { version: None }),
                specific_browser: Some(Browser {
                    name: "Microsoft Outlook",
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
                reported_platform: Some(ReportedPlatform::Macintosh { version: None }),
                bot_browser: Some(Browser {
                    name: "ExampleProxy",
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
                reported_platform: Some(ReportedPlatform::IPhone {
                    version: Some((18, 0, 0)),
                }),
                specific_browser: Some(Browser {
                    name: "MyApp",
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
                reported_platform: Some(ReportedPlatform::Windows { version: None }),
                bot_browser: Some(Browser {
                    name: "Windows",
                    version: None,
                }),
                ..Default::default()
            }
        );
    }
}
