use core::{fmt, ops::Deref};

#[cfg(feature = "serde")]
use serde::Serialize;

/**
A borrowed ASCII slice (`AsciiStr<'a>`), guaranteed to contain only ASCII
bytes (`0x00..=0x7F`).
*/
#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct AsciiStr<'a>(&'a [u8]);

impl<'a> AsciiStr<'a> {
    pub const EMPTY: AsciiStr<'static> = AsciiStr(b"");

    /// Creates an `AsciiStr` from a byte slice if all bytes are ASCII.
    pub const fn from_bytes(bytes: &'a [u8]) -> Option<Self> {
        if bytes.is_ascii() {
            Some(Self(bytes))
        } else {
            None
        }
    }

    /// Creates an `AsciiStr` from a `str` slice if all bytes are ASCII.
    pub const fn from_str(s: &'a str) -> Option<Self> {
        Self::from_bytes(s.as_bytes())
    }

    /// # Safety
    ///
    /// Every byte in `bytes` must be ASCII (`<= 0x7F`).
    pub(crate) const unsafe fn from_bytes_unchecked(bytes: &'a [u8]) -> Self {
        Self(bytes)
    }

    pub const fn as_bytes(self) -> &'a [u8] {
        self.0
    }

    pub const fn as_str(self) -> &'a str {
        // SAFETY: Every byte in `AsciiStr` is ASCII (`<= 0x7F`), which is always valid UTF-8.
        unsafe { core::str::from_utf8_unchecked(self.0) }
    }

    pub const fn len(self) -> usize {
        self.0.len()
    }

    pub const fn is_empty(self) -> bool {
        self.0.is_empty()
    }
}

impl Deref for AsciiStr<'_> {
    type Target = str;

    fn deref(&self) -> &Self::Target {
        self.as_str()
    }
}

impl AsRef<str> for AsciiStr<'_> {
    fn as_ref(&self) -> &str {
        self.as_str()
    }
}

impl AsRef<[u8]> for AsciiStr<'_> {
    fn as_ref(&self) -> &[u8] {
        self.as_bytes()
    }
}

impl fmt::Debug for AsciiStr<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        fmt::Debug::fmt(self.as_str(), f)
    }
}

impl fmt::Display for AsciiStr<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        fmt::Display::fmt(self.as_str(), f)
    }
}

#[cfg(feature = "serde")]
impl Serialize for AsciiStr<'_> {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(self.as_str())
    }
}
