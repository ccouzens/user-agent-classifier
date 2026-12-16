#[cfg(feature = "serde")]
use serde::Serialize;

use super::EngineName;

/**
Rendering engine and engine version parsed from a `User-Agent` string.
*/
#[non_exhaustive]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize))]
pub struct Engine {
    pub name: EngineName,
    pub version: Option<(u16, u16, u16)>,
}
