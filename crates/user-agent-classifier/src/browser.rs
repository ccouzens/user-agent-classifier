#[cfg(feature = "serde")]
use serde::Serialize;

use super::UaSlice;

/**
Known browser names or an unbounded fallback slice parsed from a `User-Agent`
string.
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[allow(clippy::upper_case_acronyms)]
pub enum BrowserName<S> {
    MSIE,
    MicrosoftOutlook,
    MSOffice,
    Facebook,
    BytedanceWebview,
    LinkPresentation,
    Firefox,
    Chrome,
    Safari,
    WKWebView,
    Other(S),
}

impl<S: UaSlice> BrowserName<S> {
    #[must_use]
    pub fn as_bytes(&self) -> &[u8] {
        match self {
            Self::MSIE => b"MSIE",
            Self::MicrosoftOutlook => b"Microsoft Outlook",
            Self::MSOffice => b"MSOffice",
            Self::Facebook => b"Facebook",
            Self::BytedanceWebview => b"BytedanceWebview",
            Self::LinkPresentation => b"LinkPresentation",
            Self::Firefox => b"Firefox",
            Self::Chrome => b"Chrome",
            Self::Safari => b"Safari",
            Self::WKWebView => b"WKWebView",
            Self::Other(name) => name.as_bytes(),
        }
    }
}

impl<'a> BrowserName<&'a str> {
    #[must_use]
    pub const fn as_str(&self) -> &'a str {
        match self {
            Self::MSIE => "MSIE",
            Self::MicrosoftOutlook => "Microsoft Outlook",
            Self::MSOffice => "MSOffice",
            Self::Facebook => "Facebook",
            Self::BytedanceWebview => "BytedanceWebview",
            Self::LinkPresentation => "LinkPresentation",
            Self::Firefox => "Firefox",
            Self::Chrome => "Chrome",
            Self::Safari => "Safari",
            Self::WKWebView => "WKWebView",
            Self::Other(name) => name,
        }
    }
}

#[cfg(feature = "serde")]
impl<S: Serialize> Serialize for BrowserName<S> {
    fn serialize<Ser: serde::Serializer>(&self, serializer: Ser) -> Result<Ser::Ok, Ser::Error> {
        match self {
            Self::MSIE => serializer.serialize_str("MSIE"),
            Self::MicrosoftOutlook => serializer.serialize_str("Microsoft Outlook"),
            Self::MSOffice => serializer.serialize_str("MSOffice"),
            Self::Facebook => serializer.serialize_str("Facebook"),
            Self::BytedanceWebview => serializer.serialize_str("BytedanceWebview"),
            Self::LinkPresentation => serializer.serialize_str("LinkPresentation"),
            Self::Firefox => serializer.serialize_str("Firefox"),
            Self::Chrome => serializer.serialize_str("Chrome"),
            Self::Safari => serializer.serialize_str("Safari"),
            Self::WKWebView => serializer.serialize_str("WKWebView"),
            Self::Other(name) => name.serialize(serializer),
        }
    }
}

/**
Browser name and version parsed from a `User-Agent` string.
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize))]
pub struct Browser<S> {
    pub name: BrowserName<S>,
    pub version: Option<(u16, u16, u16)>,
}
