#[cfg(feature = "serde")]
use serde::Serialize;

use super::EngineName;

/**
Rendering engine and engine version parsed from a `User-Agent` string.
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize))]
pub struct Engine {
    pub name: EngineName,
    #[cfg_attr(feature = "serde", serde(skip_serializing_if = "Option::is_none"))]
    pub version: Option<(u16, u16, u16)>,
}
