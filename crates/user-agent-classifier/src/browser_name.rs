#[cfg(feature = "serde")]
use serde::Serialize;

use super::UaSlice;

/**
Browser name parsed from a `User-Agent` string.

Dedicated variants represent browser names that do not always appear
straightforwardly in the `User-Agent` string — either not appearing verbatim at
all, or requiring additional custom rules rather than being sliced directly from
a `Name/Version` token. Other browsers are returned as [`Sliced`](Self::Sliced)
borrowing from the input slice.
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
    WKWebView,
    ValveSteamClient,
    ValveSteamHttpClient,
    Sliced(S),
}

impl<S> BrowserName<S> {
    const fn as_known_str(&self) -> Option<&'static str> {
        match self {
            Self::MSIE => Some("MSIE"),
            Self::MicrosoftOutlook => Some("Microsoft Outlook"),
            Self::MSOffice => Some("MSOffice"),
            Self::Facebook => Some("Facebook"),
            Self::BytedanceWebview => Some("BytedanceWebview"),
            Self::LinkPresentation => Some("LinkPresentation"),
            Self::WKWebView => Some("WKWebView"),
            Self::ValveSteamClient => Some("Valve Steam Client"),
            Self::ValveSteamHttpClient => Some("Valve/Steam HTTP Client"),
            Self::Sliced(_) => None,
        }
    }
}

impl<S: UaSlice> BrowserName<S> {
    #[must_use]
    pub fn as_bytes(&self) -> &[u8] {
        match self {
            Self::Sliced(name) => name.as_bytes(),
            _ => self.as_known_str().unwrap_or("").as_bytes(),
        }
    }
}

impl<'a> BrowserName<&'a str> {
    #[must_use]
    pub const fn as_str(&self) -> &'a str {
        match self {
            Self::Sliced(name) => name,
            _ => match self.as_known_str() {
                Some(s) => s,
                None => "",
            },
        }
    }
}

#[cfg(feature = "serde")]
impl<S: Serialize> Serialize for BrowserName<S> {
    fn serialize<Ser: serde::Serializer>(&self, serializer: Ser) -> Result<Ser::Ok, Ser::Error> {
        match self {
            Self::Sliced(name) => name.serialize(serializer),
            _ => serializer.serialize_str(self.as_known_str().unwrap_or("")),
        }
    }
}
