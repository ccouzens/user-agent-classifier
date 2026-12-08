#[cfg(feature = "serde")]
use serde::Serialize;

/**
Browser name and version parsed from a `User-Agent` string.
*/
#[derive(Debug, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize))]
pub struct Browser<'a, S: ?Sized = str> {
    pub name: &'a S,
    pub version: Option<(u16, u16, u16)>,
}

impl<S: ?Sized> Clone for Browser<'_, S> {
    fn clone(&self) -> Self {
        *self
    }
}

impl<S: ?Sized> Copy for Browser<'_, S> {}
