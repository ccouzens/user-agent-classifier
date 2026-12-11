#[cfg(feature = "serde")]
use serde::Serialize;

/**
Rendering engine and engine version parsed from a `User-Agent` string.
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(
    feature = "serde",
    derive(Serialize),
    serde(tag = "name", rename_all = "lowercase")
)]
pub enum Engine {
    Blink { version: Option<(u16, u16, u16)> },
    Gecko { version: Option<(u16, u16, u16)> },
    WebKit { version: Option<(u16, u16, u16)> },
    Ladybird { version: Option<(u16, u16, u16)> },
    Servo { version: Option<(u16, u16, u16)> },
    Trident { version: Option<(u16, u16, u16)> },
    EdgeHTML { version: Option<(u16, u16, u16)> },
    Other,
}

impl Engine {
    #[must_use]
    pub const fn as_str(&self) -> &'static str {
        match self {
            Self::Blink { .. } => "blink",
            Self::Gecko { .. } => "gecko",
            Self::WebKit { .. } => "webkit",
            Self::Ladybird { .. } => "ladybird",
            Self::Servo { .. } => "servo",
            Self::Trident { .. } => "trident",
            Self::EdgeHTML { .. } => "edgehtml",
            Self::Other => "other",
        }
    }

    #[must_use]
    pub const fn version(&self) -> Option<(u16, u16, u16)> {
        match self {
            Self::Blink { version }
            | Self::Gecko { version }
            | Self::WebKit { version }
            | Self::Ladybird { version }
            | Self::Servo { version }
            | Self::Trident { version }
            | Self::EdgeHTML { version } => *version,
            Self::Other => None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn engine_helpers() {
        assert_eq!(
            Engine::Blink {
                version: Some((156, 0, 0))
            }
            .as_str(),
            "blink"
        );
        assert_eq!(
            Engine::Blink {
                version: Some((156, 0, 0))
            }
            .version(),
            Some((156, 0, 0))
        );
        assert_eq!(
            Engine::Gecko {
                version: Some((160, 0, 0))
            }
            .as_str(),
            "gecko"
        );
        assert_eq!(
            Engine::Gecko {
                version: Some((160, 0, 0))
            }
            .version(),
            Some((160, 0, 0))
        );
        assert_eq!(
            Engine::WebKit {
                version: Some((27, 2, 0))
            }
            .as_str(),
            "webkit"
        );
        assert_eq!(
            Engine::WebKit {
                version: Some((27, 2, 0))
            }
            .version(),
            Some((27, 2, 0))
        );
        assert_eq!(
            Engine::Ladybird {
                version: Some((2026, 47, 7))
            }
            .as_str(),
            "ladybird"
        );
        assert_eq!(
            Engine::Ladybird {
                version: Some((2026, 47, 7))
            }
            .version(),
            Some((2026, 47, 7))
        );
        assert_eq!(
            Engine::Servo {
                version: Some((0, 8, 0))
            }
            .as_str(),
            "servo"
        );
        assert_eq!(
            Engine::Servo {
                version: Some((0, 8, 0))
            }
            .version(),
            Some((0, 8, 0))
        );
        assert_eq!(
            Engine::Trident {
                version: Some((7, 0, 0))
            }
            .as_str(),
            "trident"
        );
        assert_eq!(
            Engine::Trident {
                version: Some((7, 0, 0))
            }
            .version(),
            Some((7, 0, 0))
        );
        assert_eq!(
            Engine::EdgeHTML {
                version: Some((18, 0, 0))
            }
            .as_str(),
            "edgehtml"
        );
        assert_eq!(
            Engine::EdgeHTML {
                version: Some((18, 0, 0))
            }
            .version(),
            Some((18, 0, 0))
        );
        assert_eq!(Engine::Other.as_str(), "other");
        assert_eq!(Engine::Other.version(), None);
    }
}
