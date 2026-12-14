#[cfg(feature = "serde")]
use serde::Serialize;

use super::PlatformName;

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
pub struct Platform {
    pub name: PlatformName,
    #[cfg_attr(feature = "serde", serde(skip_serializing_if = "Option::is_none"))]
    pub version: Option<(u16, u16, u16)>,
    /**
    `true` when `version` is a frozen or reduced placeholder that browsers no
    longer update to reflect the actual OS version (for example `Android 10; K`,
    `Mac OS X 10_15_7` / `10.15`, `Windows NT 10.0`, or `CrOS ... 14541.0.0`).
    */
    #[cfg_attr(feature = "serde", serde(skip_serializing_if = "core::ops::Not::not"))]
    pub is_version_frozen: bool,
}

impl Platform {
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
                            name: PlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    let version = words
                        .peek()
                        .and_then(|w| parse_platform_version(w.as_bytes()));
                    return Some(Self {
                        name: PlatformName::Android,
                        version,
                        is_version_frozen: false,
                    });
                }
                b"CrOS"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: PlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    let _arch = words.next();
                    let version = words
                        .next()
                        .and_then(|w| parse_platform_version(w.as_bytes()));
                    let is_version_frozen = version == Some((14541, 0, 0));
                    return Some(Self {
                        name: PlatformName::CrOS,
                        version,
                        is_version_frozen,
                    });
                }
                b"iPhone"
                    if matches!(
                        current,
                        None | Some(
                            Self {
                                name: PlatformName::Linux,
                                ..
                            } | Self {
                                name: PlatformName::IPhone,
                                version: None,
                                ..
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
                        name: PlatformName::IPhone,
                        version,
                        is_version_frozen: false,
                    });
                }
                b"iPad"
                    if matches!(
                        current,
                        None | Some(
                            Self {
                                name: PlatformName::Linux,
                                ..
                            } | Self {
                                name: PlatformName::IPad,
                                version: None,
                                ..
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
                        name: PlatformName::IPad,
                        version,
                        is_version_frozen: false,
                    });
                }
                b"CPU"
                    if matches!(
                        current,
                        Some(Self {
                            name: PlatformName::IPad,
                            version: None,
                            ..
                        })
                    ) =>
                {
                    if words.next().is_some_and(|w| w.as_bytes() == b"OS")
                        && let Some(version) = words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    {
                        return Some(Self {
                            name: PlatformName::IPad,
                            version: Some(version),
                            is_version_frozen: false,
                        });
                    }
                }
                b"iOS"
                    if matches!(
                        current,
                        Some(Self {
                            name: PlatformName::IPhone | PlatformName::IPad,
                            version: None,
                            ..
                        })
                    ) =>
                {
                    if let Some(current) = current
                        && let Some(version) = words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    {
                        return Some(Self {
                            name: current.name,
                            version: Some(version),
                            is_version_frozen: false,
                        });
                    }
                }
                b"Mac"
                    if matches!(
                        current,
                        Some(Self {
                            name: PlatformName::Macintosh,
                            version: None,
                            ..
                        })
                    ) =>
                {
                    if words.next().is_some_and(|w| w.as_bytes() == b"OS")
                        && words.next().is_some_and(|w| w.as_bytes() == b"X")
                        && let Some(version) = words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    {
                        let is_version_frozen = matches!(version, (10, 15, 7 | 0));
                        return Some(Self {
                            name: PlatformName::Macintosh,
                            version: Some(version),
                            is_version_frozen,
                        });
                    }
                }
                b"Windows"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: PlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    let version = if words.peek().is_some_and(|w| w.as_bytes() == b"NT") {
                        words.next();
                        words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    } else {
                        None
                    };
                    let is_version_frozen = version == Some((10, 0, 0));
                    return Some(Self {
                        name: PlatformName::Windows,
                        version,
                        is_version_frozen,
                    });
                }
                b"Macintosh"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: PlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    return Some(Self {
                        name: PlatformName::Macintosh,
                        version: None,
                        is_version_frozen: false,
                    });
                }
                b"Linux" if current.is_none() => {
                    return Some(Self {
                        name: PlatformName::Linux,
                        version: None,
                        is_version_frozen: false,
                    });
                }
                b"PlayStation" if current.is_none() => {
                    if let Some(next) = words.next() {
                        if let Some(ver) = next.strip_ascii_prefix("4/") {
                            return Some(Self {
                                name: PlatformName::PlayStation4,
                                version: parse_platform_version(ver.as_bytes()),
                                is_version_frozen: false,
                            });
                        }
                        if let Some(ver) = next.strip_ascii_prefix("5/") {
                            return Some(Self {
                                name: PlatformName::PlayStation5,
                                version: parse_platform_version(ver.as_bytes()),
                                is_version_frozen: false,
                            });
                        }
                    }
                }
                b"Xbox"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: PlatformName::Windows,
                            ..
                        })
                    ) =>
                {
                    if words.peek().is_some_and(|w| w.as_bytes() == b"One") {
                        return Some(Self {
                            name: PlatformName::XboxOne,
                            version: None,
                            is_version_frozen: false,
                        });
                    }
                }
                b"Tizen"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: PlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    let version = words
                        .peek()
                        .and_then(|w| parse_platform_version(w.as_bytes()));
                    return Some(Self {
                        name: PlatformName::Tizen,
                        version,
                        is_version_frozen: false,
                    });
                }
                b"Web0S"
                    if matches!(
                        current,
                        None | Some(Self {
                            name: PlatformName::Linux,
                            ..
                        })
                    ) =>
                {
                    return Some(Self {
                        name: PlatformName::WebOS,
                        version: None,
                        is_version_frozen: false,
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
