#[cfg(feature = "serde")]
use serde::Serialize;

use super::ReportedPlatformName;

/**
Bounded platform classification as reported in the `User-Agent` string.

Browser Implementations & Documentation:
- Chromium (Blink):
  - <https://chromium.googlesource.com/chromium/src/+/989bfb21678bad41c86612a54df922726246ecd7/components/embedder_support/user_agent_utils.cc>
  - <https://developer.chrome.com/docs/android/identify-googlebooks>
- Gecko (Firefox):
  - <https://github.com/mozilla-firefox/firefox/blob/5866b3015de8fc803012d8ab800d8c38df1ea5e8/netwerk/protocol/http/nsHttpHandler.cpp>
- Samsung Internet:
  - <https://developer.samsung.com/browser/user-agent-string-format.html>
- WebKit (Safari / WebKitGTK):
  - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/mac/UserAgentMac.mm>
  - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/ios/UserAgentIOS.mm>
  - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/glib/UserAgentGLib.cpp>
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize))]
pub struct ReportedPlatform {
    pub name: ReportedPlatformName,
    #[cfg_attr(feature = "serde", serde(skip_serializing_if = "Option::is_none"))]
    pub version: Option<(u16, u16, u16)>,
}

impl ReportedPlatform {
    pub(super) fn parse_segment<S: super::ua_slice::UaSlice>(
        segment: S,
        current: Option<Self>,
    ) -> Option<Self> {
        let mut words = super::ua_slice::SplitWhitespace::new(segment).peekable();
        while let Some(word) = words.next() {
            match word.as_bytes() {
                b"Android"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: ReportedPlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    let version = words
                        .peek()
                        .and_then(|w| parse_platform_version(w.as_bytes()));
                    return Some(Self {
                        name: ReportedPlatformName::Android,
                        version,
                    });
                }
                b"CrOS"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: ReportedPlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    let _arch = words.next();
                    let version = words
                        .next()
                        .and_then(|w| parse_platform_version(w.as_bytes()))
                        .filter(|&v| v != (14541, 0, 0));
                    return Some(Self {
                        name: ReportedPlatformName::CrOS,
                        version,
                    });
                }
                b"iPhone"
                    if matches!(
                        current,
                        None | Some(
                            Self {
                                name: ReportedPlatformName::Linux,
                                ..
                            } | Self {
                                name: ReportedPlatformName::IPhone,
                                version: None,
                            }
                        )
                    ) =>
                {
                    let version = if words.peek().is_some_and(|w| w.as_bytes() == b"OS") {
                        words.next();
                        words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    } else {
                        None
                    };
                    return Some(Self {
                        name: ReportedPlatformName::IPhone,
                        version,
                    });
                }
                b"iPad"
                    if matches!(
                        current,
                        None | Some(
                            Self {
                                name: ReportedPlatformName::Linux,
                                ..
                            } | Self {
                                name: ReportedPlatformName::IPad,
                                version: None,
                            }
                        )
                    ) =>
                {
                    let version = if words.peek().is_some_and(|w| w.as_bytes() == b"OS") {
                        words.next();
                        words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    } else {
                        None
                    };
                    return Some(Self {
                        name: ReportedPlatformName::IPad,
                        version,
                    });
                }
                b"CPU"
                    if matches!(
                        current,
                        Some(Self {
                            name: ReportedPlatformName::IPad,
                            version: None,
                        })
                    ) =>
                {
                    if words.next().is_some_and(|w| w.as_bytes() == b"OS")
                        && let Some(version) = words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    {
                        return Some(Self {
                            name: ReportedPlatformName::IPad,
                            version: Some(version),
                        });
                    }
                }
                b"Mac"
                    if matches!(
                        current,
                        Some(Self {
                            name: ReportedPlatformName::Macintosh,
                            version: None,
                        })
                    ) =>
                {
                    if words.next().is_some_and(|w| w.as_bytes() == b"OS")
                        && words.next().is_some_and(|w| w.as_bytes() == b"X")
                        && let Some(version) = words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                            .filter(|&v| v != (10, 15, 7) && v != (10, 15, 0))
                    {
                        return Some(Self {
                            name: ReportedPlatformName::Macintosh,
                            version: Some(version),
                        });
                    }
                }
                b"Windows"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: ReportedPlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    let version = if words.peek().is_some_and(|w| w.as_bytes() == b"NT") {
                        words.next();
                        words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                            .filter(|&v| v != (10, 0, 0))
                    } else {
                        None
                    };
                    return Some(Self {
                        name: ReportedPlatformName::Windows,
                        version,
                    });
                }
                b"Macintosh"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: ReportedPlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    return Some(Self {
                        name: ReportedPlatformName::Macintosh,
                        version: None,
                    });
                }
                b"Linux" if current.is_none() => {
                    return Some(Self {
                        name: ReportedPlatformName::Linux,
                        version: None,
                    });
                }
                b"PlayStation" if current.is_none() => {
                    if let Some(next) = words.next() {
                        if let Some(ver) = next.strip_ascii_prefix("4/") {
                            return Some(Self {
                                name: ReportedPlatformName::PlayStation4,
                                version: parse_platform_version(ver.as_bytes()),
                            });
                        }
                        if let Some(ver) = next.strip_ascii_prefix("5/") {
                            return Some(Self {
                                name: ReportedPlatformName::PlayStation5,
                                version: parse_platform_version(ver.as_bytes()),
                            });
                        }
                    }
                }
                b"Xbox"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: ReportedPlatformName::Windows,
                            ..
                        })
                    ) =>
                {
                    if words.peek().is_some_and(|w| w.as_bytes() == b"One") {
                        return Some(Self {
                            name: ReportedPlatformName::XboxOne,
                            version: None,
                        });
                    }
                }
                b"Tizen"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: ReportedPlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    let version = words
                        .peek()
                        .and_then(|w| parse_platform_version(w.as_bytes()));
                    return Some(Self {
                        name: ReportedPlatformName::Tizen,
                        version,
                    });
                }
                b"Web0S"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: ReportedPlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    return Some(Self {
                        name: ReportedPlatformName::WebOS,
                        version: None,
                    });
                }
                _ => {}
            }
        }
        None
    }
}

fn parse_platform_version(version: &[u8]) -> Option<(u16, u16, u16)> {
    let mut parts = version.split(|&b| matches!(b, b'.' | b'_'));
    let major = super::parse::parse_leading_u16(parts.next()?)?;
    let minor = parts
        .next()
        .and_then(super::parse::parse_leading_u16)
        .unwrap_or(0);
    let patch = parts
        .next()
        .and_then(super::parse::parse_leading_u16)
        .unwrap_or(0);
    Some((major, minor, patch))
}
