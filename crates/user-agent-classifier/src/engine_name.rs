#[cfg(feature = "serde")]
use serde::Serialize;

/**
Rendering engine parsed from a `User-Agent` string.
*/
#[non_exhaustive]
#[repr(u8)]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize), serde(rename_all = "lowercase"))]
pub enum EngineName {
    Blink = 1,
    EdgeHTML = 2,
    Gecko = 3,
    Ladybird = 4,
    Servo = 5,
    Trident = 6,
    WebKit = 7,
}

impl EngineName {
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Blink => "blink",
            Self::Gecko => "gecko",
            Self::WebKit => "webkit",
            Self::Ladybird => "ladybird",
            Self::Servo => "servo",
            Self::Trident => "trident",
            Self::EdgeHTML => "edgehtml",
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn engine_name_as_str() {
        assert_eq!(EngineName::Blink.as_str(), "blink");
        assert_eq!(EngineName::Gecko.as_str(), "gecko");
        assert_eq!(EngineName::WebKit.as_str(), "webkit");
        assert_eq!(EngineName::Ladybird.as_str(), "ladybird");
        assert_eq!(EngineName::Servo.as_str(), "servo");
        assert_eq!(EngineName::Trident.as_str(), "trident");
        assert_eq!(EngineName::EdgeHTML.as_str(), "edgehtml");
    }
}
