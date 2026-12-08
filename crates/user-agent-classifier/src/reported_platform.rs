#[cfg(feature = "serde")]
use serde::Serialize;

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
pub enum ReportedPlatform {
    /**
    Android (`Android`).

    - Chromium (`GetUnifiedPlatform()`): returns `"Linux; Android 10; K"` on
      Android phones/tablets.
    - Firefox (`InitUserAgentComponents()`): sets `mPlatform` to `"Android"`
      followed by the Android major version (floored to `"10"` if `< 10`),
      with `mCompatDevice` set to `"Mobile"` or `"TV"`.
    - WebKitGTK (`UserAgentGLib.cpp`): mobile Linux builds emit
      `"Linux; like Android 4.4"`.

    - <https://chromium.googlesource.com/chromium/src/+/989bfb21678bad41c86612a54df922726246ecd7/components/embedder_support/user_agent_utils.cc>
    - <https://github.com/mozilla-firefox/firefox/blob/5866b3015de8fc803012d8ab800d8c38df1ea5e8/netwerk/protocol/http/nsHttpHandler.cpp>
    - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/glib/UserAgentGLib.cpp>
    */
    Android { version: Option<(u16, u16, u16)> },
    /**
    ChromeOS or GoogleBook OS (`CrOS`).

    - Chromium (`GetUnifiedPlatform()`): returns
      `"X11; CrOS x86_64 14541.0.0"` on ChromeOS, and also on Android desktop /
      Android XR (Googlebooks) when `kAndroidDesktopUASpoofAsChromeOS` is
      enabled.

    - <https://chromium.googlesource.com/chromium/src/+/989bfb21678bad41c86612a54df922726246ecd7/components/embedder_support/user_agent_utils.cc>
    - <https://developer.chrome.com/docs/android/identify-googlebooks>
    */
    CrOS { version: Option<(u16, u16, u16)> },
    /**
    iPad in mobile mode (`iPad`).

    - WebKit (`UserAgentIOS.mm`): emits `"iPad"` via
      `deviceNameForUserAgent()` with `"CPU OS <ver> like Mac OS X"` when not in
      `UserAgentType::Desktop` mode.
    - Chromium (`GetUnifiedPlatform()`): returns
      `"iPad; CPU iPad OS 14_0 like Mac OS X"` on tablets.

    - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/ios/UserAgentIOS.mm>
    - <https://chromium.googlesource.com/chromium/src/+/989bfb21678bad41c86612a54df922726246ecd7/components/embedder_support/user_agent_utils.cc>
    */
    IPad { version: Option<(u16, u16, u16)> },
    /**
    iPhone or iPod touch (`iPhone`).

    - WebKit (`UserAgentIOS.mm`): emits `"iPhone"` (or `"iPod touch"`) via
      `deviceNameForUserAgent()` with `"CPU iPhone OS <ver> like Mac OS X"`.
    - Chromium (`GetUnifiedPlatform()`): returns
      `"iPhone; CPU iPhone OS 14_0 like Mac OS X"` on phones.
    - Firefox (`InitUserAgentComponents()`): sets `mPlatform` to `"iPhone"` and
      `mCompatDevice` to `"CPU iPhone OS 18_0 like Mac OS X"`.

    - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/ios/UserAgentIOS.mm>
    - <https://chromium.googlesource.com/chromium/src/+/989bfb21678bad41c86612a54df922726246ecd7/components/embedder_support/user_agent_utils.cc>
    - <https://github.com/mozilla-firefox/firefox/blob/5866b3015de8fc803012d8ab800d8c38df1ea5e8/netwerk/protocol/http/nsHttpHandler.cpp>
    */
    IPhone { version: Option<(u16, u16, u16)> },
    /**
    Linux, or Android in "Desktop site" / DeX mode (`Linux`).

    - Chromium (`GetUnifiedPlatform()`): returns `"X11; Linux x86_64"` on
      Linux, and on Android desktop/XR when `kAndroidDesktopUASpoofAsChromeOS`
      is disabled.
    - Firefox (`InitUserAgentComponents()`): sets `mPlatform` to `"X11"` (or
      `"X11; Ubuntu"` under Ubuntu Snap) with `"Linux x86_64"`.
    - Samsung Internet: uses `"X11; Linux x86_64"` in Desktop mode / Samsung
      DeX (`Mozilla/5.0 (X11; Linux x86_64) ... SamsungBrowser/...`).
    - WebKitGTK (`UserAgentGLib.cpp`): emits `"X11; Linux x86_64"` on desktop
      Linux.

    - <https://chromium.googlesource.com/chromium/src/+/989bfb21678bad41c86612a54df922726246ecd7/components/embedder_support/user_agent_utils.cc>
    - <https://github.com/mozilla-firefox/firefox/blob/5866b3015de8fc803012d8ab800d8c38df1ea5e8/netwerk/protocol/http/nsHttpHandler.cpp>
    - <https://developer.samsung.com/browser/user-agent-string-format.html>
    - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/glib/UserAgentGLib.cpp>
    */
    Linux,
    /**
    macOS or iPadOS in desktop mode (`Macintosh`).

    - WebKit (`UserAgentMac.mm` & `UserAgentIOS.mm`): returns
      `"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ..."` on macOS and on
      iPadOS when `type == UserAgentType::Desktop` (the default on iPadOS).
    - Chromium (`GetUnifiedPlatform()`): returns
      `"Macintosh; Intel Mac OS X 10_15_7"`.
    - Firefox (`InitUserAgentComponents()`): sets `mPlatform` to `"Macintosh"`
      with `"Intel Mac OS X 10.15"`.

    - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/mac/UserAgentMac.mm>
    - <https://github.com/WebKit/WebKit/blob/2ea5b33be7f0ffde238363fa949ca0eb33aa3565/Source/WebCore/platform/ios/UserAgentIOS.mm>
    - <https://chromium.googlesource.com/chromium/src/+/989bfb21678bad41c86612a54df922726246ecd7/components/embedder_support/user_agent_utils.cc>
    - <https://github.com/mozilla-firefox/firefox/blob/5866b3015de8fc803012d8ab800d8c38df1ea5e8/netwerk/protocol/http/nsHttpHandler.cpp>
    */
    Macintosh { version: Option<(u16, u16, u16)> },
    /**
    Windows, including Windows tablets and 2-in-1s (`Windows`).

    - Chromium (`GetUnifiedPlatform()`): returns
      `"Windows NT 10.0; Win64; x64"`.
    - Firefox (`InitUserAgentComponents()`): hardcodes `OSCPU_WINDOWS` to
      `"Windows NT 10.0"` (`"Windows NT 10.0; Win64; x64"` on x64 and ARM64
      Windows 11+).

    - <https://chromium.googlesource.com/chromium/src/+/989bfb21678bad41c86612a54df922726246ecd7/components/embedder_support/user_agent_utils.cc>
    - <https://github.com/mozilla-firefox/firefox/blob/5866b3015de8fc803012d8ab800d8c38df1ea5e8/netwerk/protocol/http/nsHttpHandler.cpp>
    */
    Windows { version: Option<(u16, u16, u16)> },
    /**
    PlayStation 4 (`PlayStation4`).
    */
    PlayStation4 { version: Option<(u16, u16, u16)> },
    /**
    PlayStation 5 (`PlayStation5`).
    */
    PlayStation5 { version: Option<(u16, u16, u16)> },
    /**
    Xbox One (`XboxOne`).
    */
    XboxOne,
    /**
    Tizen (`Tizen`).
    */
    Tizen { version: Option<(u16, u16, u16)> },
    /**
    LG webOS (`WebOS`).
    */
    WebOS,
    /**
    Any other or unrecognized platform (e.g. Chromium's `"Fuchsia"`, non-browser
    clients such as `curl`, or omitted platform comments).
    */
    Other,
}

impl ReportedPlatform {
    #[must_use]
    pub const fn as_str(&self) -> &'static str {
        match self {
            Self::Android { .. } => "Android",
            Self::CrOS { .. } => "CrOS",
            Self::IPad { .. } => "iPad",
            Self::IPhone { .. } => "iPhone",
            Self::Linux => "Linux",
            Self::Macintosh { .. } => "Macintosh",
            Self::Windows { .. } => "Windows",
            Self::PlayStation4 { .. } => "PlayStation4",
            Self::PlayStation5 { .. } => "PlayStation5",
            Self::XboxOne => "XboxOne",
            Self::Tizen { .. } => "Tizen",
            Self::WebOS => "WebOS",
            Self::Other => "Other",
        }
    }

    #[must_use]
    pub const fn version(&self) -> Option<(u16, u16, u16)> {
        match self {
            Self::Android { version }
            | Self::CrOS { version }
            | Self::IPad { version }
            | Self::IPhone { version }
            | Self::Macintosh { version }
            | Self::Windows { version }
            | Self::PlayStation4 { version }
            | Self::PlayStation5 { version }
            | Self::Tizen { version } => *version,
            Self::Linux | Self::XboxOne | Self::WebOS | Self::Other => None,
        }
    }
}

#[cfg(feature = "serde")]
impl Serialize for ReportedPlatform {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(self.as_str())
    }
}

impl ReportedPlatform {
    pub(super) fn parse_segment<'a, S: super::ua_slice::UaSlice<'a>>(
        segment: S,
        current: Option<Self>,
    ) -> Option<Self> {
        let mut words = super::ua_slice::SplitWhitespace::new(segment).peekable();
        while let Some(word) = words.next() {
            match word.as_bytes() {
                b"Android" if matches!(current, None | Some(Self::Linux)) => {
                    let version = words
                        .peek()
                        .and_then(|w| parse_platform_version(w.as_bytes()));
                    return Some(Self::Android { version });
                }
                b"CrOS" if matches!(current, None | Some(Self::Linux)) => {
                    let _arch = words.next();
                    let version = words
                        .next()
                        .and_then(|w| parse_platform_version(w.as_bytes()))
                        .filter(|&v| v != (14541, 0, 0));
                    return Some(Self::CrOS { version });
                }
                b"iPhone"
                    if matches!(
                        current,
                        None | Some(Self::Linux | Self::IPhone { version: None })
                    ) =>
                {
                    let version = if words
                        .peek()
                        .copied()
                        .map(super::ua_slice::UaSlice::as_bytes)
                        == Some(b"OS")
                    {
                        words.next();
                        words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    } else {
                        None
                    };
                    return Some(Self::IPhone { version });
                }
                b"iPad"
                    if matches!(
                        current,
                        None | Some(Self::Linux | Self::IPad { version: None })
                    ) =>
                {
                    let version = if words
                        .peek()
                        .copied()
                        .map(super::ua_slice::UaSlice::as_bytes)
                        == Some(b"OS")
                    {
                        words.next();
                        words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    } else {
                        None
                    };
                    return Some(Self::IPad { version });
                }
                b"CPU" if matches!(current, Some(Self::IPad { version: None })) => {
                    if words.next().map(super::ua_slice::UaSlice::as_bytes) == Some(b"OS")
                        && let Some(version) = words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                    {
                        return Some(Self::IPad {
                            version: Some(version),
                        });
                    }
                }
                b"Mac" if matches!(current, Some(Self::Macintosh { version: None })) => {
                    if words.next().map(super::ua_slice::UaSlice::as_bytes) == Some(b"OS")
                        && words.next().map(super::ua_slice::UaSlice::as_bytes) == Some(b"X")
                        && let Some(version) = words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                            .filter(|&v| v != (10, 15, 7) && v != (10, 15, 0))
                    {
                        return Some(Self::Macintosh {
                            version: Some(version),
                        });
                    }
                }
                b"Windows" if matches!(current, None | Some(Self::Linux)) => {
                    let version = if words
                        .peek()
                        .copied()
                        .map(super::ua_slice::UaSlice::as_bytes)
                        == Some(b"NT")
                    {
                        words.next();
                        words
                            .next()
                            .and_then(|w| parse_platform_version(w.as_bytes()))
                            .filter(|&v| v != (10, 0, 0))
                    } else {
                        None
                    };
                    return Some(Self::Windows { version });
                }
                b"Macintosh" if matches!(current, None | Some(Self::Linux)) => {
                    return Some(Self::Macintosh { version: None });
                }
                b"Linux" if current.is_none() => {
                    return Some(Self::Linux);
                }
                b"PlayStation" if current.is_none() => {
                    if let Some(next) = words.next() {
                        if let Some(ver) = next.strip_ascii_prefix("4/") {
                            return Some(Self::PlayStation4 {
                                version: parse_platform_version(ver.as_bytes()),
                            });
                        }
                        if let Some(ver) = next.strip_ascii_prefix("5/") {
                            return Some(Self::PlayStation5 {
                                version: parse_platform_version(ver.as_bytes()),
                            });
                        }
                    }
                }
                b"Xbox" if matches!(current, None | Some(Self::Windows { .. })) => {
                    if words
                        .peek()
                        .copied()
                        .map(super::ua_slice::UaSlice::as_bytes)
                        == Some(b"One")
                    {
                        return Some(Self::XboxOne);
                    }
                }
                b"Tizen" if matches!(current, None | Some(Self::Linux)) => {
                    let version = words
                        .peek()
                        .and_then(|w| parse_platform_version(w.as_bytes()));
                    return Some(Self::Tizen { version });
                }
                b"Web0S" if matches!(current, None | Some(Self::Linux)) => {
                    return Some(Self::WebOS);
                }
                _ => {}
            }
        }
        None
    }
}

fn parse_platform_version(version: &[u8]) -> Option<(u16, u16, u16)> {
    let mut parts = version.split(|&b| b == b'.' || b == b'_');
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn platform_helpers() {
        assert_eq!(
            ReportedPlatform::Android {
                version: Some((10, 0, 0))
            }
            .as_str(),
            "Android"
        );
        assert_eq!(
            ReportedPlatform::Android {
                version: Some((10, 0, 0))
            }
            .version(),
            Some((10, 0, 0))
        );
        assert_eq!(ReportedPlatform::CrOS { version: None }.as_str(), "CrOS");
        assert_eq!(ReportedPlatform::Linux.as_str(), "Linux");
        assert_eq!(ReportedPlatform::Linux.version(), None);
        assert_eq!(
            ReportedPlatform::IPhone {
                version: Some((18, 0, 0))
            }
            .as_str(),
            "iPhone"
        );
        assert_eq!(
            ReportedPlatform::IPad {
                version: Some((17, 4, 0))
            }
            .as_str(),
            "iPad"
        );
        assert_eq!(
            ReportedPlatform::Macintosh {
                version: Some((10, 15, 7))
            }
            .as_str(),
            "Macintosh"
        );
        assert_eq!(
            ReportedPlatform::Windows {
                version: Some((10, 0, 0))
            }
            .as_str(),
            "Windows"
        );
        assert_eq!(ReportedPlatform::Other.as_str(), "Other");
        assert_eq!(ReportedPlatform::Other.version(), None);
    }
}
