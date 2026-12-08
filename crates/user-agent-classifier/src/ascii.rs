use core::{fmt, ops::Deref};

#[cfg(feature = "serde")]
use serde::Serialize;

/**
A borrowed ASCII string slice (`&AsciiStr`), guaranteed to contain only ASCII
bytes (`0x00..=0x7F`).
*/
#[derive(PartialEq, Eq, PartialOrd, Ord, Hash)]
#[repr(transparent)]
pub struct AsciiStr([u8]);

impl AsciiStr {
    pub const EMPTY: &'static Self = {
        // SAFETY: An empty byte slice is valid ASCII and `AsciiStr` is `#[repr(transparent)]` over `[u8]`.
        unsafe { Self::from_bytes_unchecked(b"") }
    };

    /// Creates an `&AsciiStr` from a byte slice if all bytes are ASCII.
    pub const fn from_bytes(bytes: &[u8]) -> Option<&Self> {
        if bytes.is_ascii() {
            // SAFETY: `bytes.is_ascii()` guarantees every byte is `<= 0x7F`.
            Some(unsafe { Self::from_bytes_unchecked(bytes) })
        } else {
            None
        }
    }

    /// Creates an `&AsciiStr` from a `str` slice if all bytes are ASCII.
    pub const fn from_str(s: &str) -> Option<&Self> {
        Self::from_bytes(s.as_bytes())
    }

    /// # Safety
    ///
    /// Every byte in `bytes` must be ASCII (`<= 0x7F`).
    pub(crate) const unsafe fn from_bytes_unchecked(bytes: &[u8]) -> &Self {
        // SAFETY: `AsciiStr` is `#[repr(transparent)]` over `[u8]`.
        unsafe { &*(bytes as *const [u8] as *const Self) }
    }

    pub const fn as_bytes(&self) -> &[u8] {
        &self.0
    }

    pub const fn as_str(&self) -> &str {
        // SAFETY: Every byte in `AsciiStr` is ASCII (`<= 0x7F`), which is always valid UTF-8.
        unsafe { core::str::from_utf8_unchecked(&self.0) }
    }

    pub const fn len(&self) -> usize {
        self.0.len()
    }

    pub const fn is_empty(&self) -> bool {
        self.0.is_empty()
    }
}

impl Deref for AsciiStr {
    type Target = str;

    fn deref(&self) -> &Self::Target {
        self.as_str()
    }
}

impl AsRef<str> for AsciiStr {
    fn as_ref(&self) -> &str {
        self.as_str()
    }
}

impl AsRef<[u8]> for AsciiStr {
    fn as_ref(&self) -> &[u8] {
        self.as_bytes()
    }
}

impl fmt::Debug for AsciiStr {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        fmt::Debug::fmt(self.as_str(), f)
    }
}

impl fmt::Display for AsciiStr {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        fmt::Display::fmt(self.as_str(), f)
    }
}

#[cfg(feature = "serde")]
impl Serialize for AsciiStr {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(self.as_str())
    }
}
