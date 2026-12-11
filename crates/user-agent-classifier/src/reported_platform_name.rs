#[cfg(feature = "serde")]
use serde::Serialize;

/**
Bounded platform name as reported in the `User-Agent` string.
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize))]
pub enum ReportedPlatformName {
    Android,
    CrOS,
    #[cfg_attr(feature = "serde", serde(rename = "iPad"))]
    IPad,
    #[cfg_attr(feature = "serde", serde(rename = "iPhone"))]
    IPhone,
    Linux,
    Macintosh,
    Windows,
    PlayStation4,
    PlayStation5,
    XboxOne,
    Tizen,
    WebOS,
}

impl ReportedPlatformName {
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Android => "Android",
            Self::CrOS => "CrOS",
            Self::IPad => "iPad",
            Self::IPhone => "iPhone",
            Self::Linux => "Linux",
            Self::Macintosh => "Macintosh",
            Self::Windows => "Windows",
            Self::PlayStation4 => "PlayStation4",
            Self::PlayStation5 => "PlayStation5",
            Self::XboxOne => "XboxOne",
            Self::Tizen => "Tizen",
            Self::WebOS => "WebOS",
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reported_platform_name_as_str() {
        assert_eq!(ReportedPlatformName::Android.as_str(), "Android");
        assert_eq!(ReportedPlatformName::CrOS.as_str(), "CrOS");
        assert_eq!(ReportedPlatformName::IPad.as_str(), "iPad");
        assert_eq!(ReportedPlatformName::IPhone.as_str(), "iPhone");
        assert_eq!(ReportedPlatformName::Linux.as_str(), "Linux");
        assert_eq!(ReportedPlatformName::Macintosh.as_str(), "Macintosh");
        assert_eq!(ReportedPlatformName::Windows.as_str(), "Windows");
        assert_eq!(ReportedPlatformName::PlayStation4.as_str(), "PlayStation4");
        assert_eq!(ReportedPlatformName::PlayStation5.as_str(), "PlayStation5");
        assert_eq!(ReportedPlatformName::XboxOne.as_str(), "XboxOne");
        assert_eq!(ReportedPlatformName::Tizen.as_str(), "Tizen");
        assert_eq!(ReportedPlatformName::WebOS.as_str(), "WebOS");
    }
}
