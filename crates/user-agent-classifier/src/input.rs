use crate::ascii::AsciiStr;

/**
Input types accepted by [`parse`](crate::parse).

Implemented for `str`, `[u8]`, `[u8; N]`, and [`AsciiStr`].
*/
pub trait UaInput {
    type Slice: UaSlice + ?Sized;

    fn as_ua_slice(&self) -> &Self::Slice;
}

/**
Slice representation used internally by [`parse`](crate::parse) and returned in
[`Browser::name`](crate::Browser::name).
*/
pub trait UaSlice: UaInput<Slice = Self> + 'static {
    const EMPTY: &'static Self;

    fn from_ascii_literal(s: &'static str) -> &'static Self;
    fn as_bytes(&self) -> &[u8];
    fn split_at_checked(&self, mid: usize) -> Option<(&Self, &Self)>;
    fn strip_ascii_prefix(&self, prefix: &str) -> Option<&Self>;
    fn split_once_ascii(&self, sep: u8) -> Option<(&Self, &Self)>;
    fn rsplit_once_ascii(&self, sep: u8) -> Option<(&Self, &Self)>;
    fn trim_whitespace(&self) -> &Self;
    fn trim_start_whitespace(&self) -> &Self;
    fn trim_start_whitespace_or_semicolon(&self) -> &Self;
    fn contains_whitespace(&self) -> bool;
    fn next_whitespace_word(&self) -> Option<(&Self, &Self)>;
}

impl UaInput for str {
    type Slice = str;

    fn as_ua_slice(&self) -> &Self::Slice {
        self
    }
}

impl UaSlice for str {
    const EMPTY: &'static Self = "";

    fn from_ascii_literal(s: &'static str) -> &'static Self {
        s
    }

    fn as_bytes(&self) -> &[u8] {
        str::as_bytes(self)
    }

    fn split_at_checked(&self, mid: usize) -> Option<(&Self, &Self)> {
        str::split_at_checked(self, mid)
    }

    fn strip_ascii_prefix(&self, prefix: &str) -> Option<&Self> {
        str::strip_prefix(self, prefix)
    }

    fn split_once_ascii(&self, sep: u8) -> Option<(&Self, &Self)> {
        if sep.is_ascii() {
            str::split_once(self, sep as char)
        } else {
            None
        }
    }

    fn rsplit_once_ascii(&self, sep: u8) -> Option<(&Self, &Self)> {
        if sep.is_ascii() {
            str::rsplit_once(self, sep as char)
        } else {
            None
        }
    }

    fn trim_whitespace(&self) -> &Self {
        str::trim(self)
    }

    fn trim_start_whitespace(&self) -> &Self {
        str::trim_start(self)
    }

    fn trim_start_whitespace_or_semicolon(&self) -> &Self {
        str::trim_start_matches(self, |c: char| c.is_whitespace() || c == ';')
    }

    fn contains_whitespace(&self) -> bool {
        str::contains(self, char::is_whitespace)
    }

    fn next_whitespace_word(&self) -> Option<(&Self, &Self)> {
        let trimmed = self.trim_start();
        if trimmed.is_empty() {
            return None;
        }
        match trimmed.find(char::is_whitespace) {
            Some(idx) => trimmed.split_at_checked(idx),
            None => Some((trimmed, "")),
        }
    }
}

impl UaInput for [u8] {
    type Slice = [u8];

    fn as_ua_slice(&self) -> &Self::Slice {
        self
    }
}

impl<const N: usize> UaInput for [u8; N] {
    type Slice = [u8];

    fn as_ua_slice(&self) -> &Self::Slice {
        self.as_slice()
    }
}

impl UaSlice for [u8] {
    const EMPTY: &'static Self = b"";

    fn from_ascii_literal(s: &'static str) -> &'static Self {
        s.as_bytes()
    }

    fn as_bytes(&self) -> &[u8] {
        self
    }

    fn split_at_checked(&self, mid: usize) -> Option<(&Self, &Self)> {
        <[u8]>::split_at_checked(self, mid)
    }

    fn strip_ascii_prefix(&self, prefix: &str) -> Option<&Self> {
        <[u8]>::strip_prefix(self, prefix.as_bytes())
    }

    fn split_once_ascii(&self, sep: u8) -> Option<(&Self, &Self)> {
        let idx = self.iter().position(|&b| b == sep)?;
        let (head, tail) = <[u8]>::split_at_checked(self, idx)?;
        let (_, rest) = <[u8]>::split_at_checked(tail, 1)?;
        Some((head, rest))
    }

    fn rsplit_once_ascii(&self, sep: u8) -> Option<(&Self, &Self)> {
        let idx = self.iter().rposition(|&b| b == sep)?;
        let (head, tail) = <[u8]>::split_at_checked(self, idx)?;
        let (_, rest) = <[u8]>::split_at_checked(tail, 1)?;
        Some((head, rest))
    }

    fn trim_whitespace(&self) -> &Self {
        self.trim_ascii()
    }

    fn trim_start_whitespace(&self) -> &Self {
        self.trim_ascii_start()
    }

    fn trim_start_whitespace_or_semicolon(&self) -> &Self {
        match self
            .iter()
            .position(|&b| !(b.is_ascii_whitespace() || b == b';'))
        {
            Some(idx) => self.get(idx..).unwrap_or(b""),
            None => b"",
        }
    }

    fn contains_whitespace(&self) -> bool {
        self.iter().any(u8::is_ascii_whitespace)
    }

    fn next_whitespace_word(&self) -> Option<(&Self, &Self)> {
        let trimmed = self.trim_ascii_start();
        if trimmed.is_empty() {
            return None;
        }
        match trimmed.iter().position(u8::is_ascii_whitespace) {
            Some(idx) => <[u8]>::split_at_checked(trimmed, idx),
            None => Some((trimmed, b"")),
        }
    }
}

impl UaInput for AsciiStr {
    type Slice = AsciiStr;

    fn as_ua_slice(&self) -> &Self::Slice {
        self
    }
}

impl UaSlice for AsciiStr {
    const EMPTY: &'static Self = AsciiStr::EMPTY;

    fn from_ascii_literal(s: &'static str) -> &'static Self {
        AsciiStr::from_str(s).unwrap_or(AsciiStr::EMPTY)
    }

    fn as_bytes(&self) -> &[u8] {
        AsciiStr::as_bytes(self)
    }

    fn split_at_checked(&self, mid: usize) -> Option<(&Self, &Self)> {
        let (a, b) = <[u8]>::split_at_checked(self.as_bytes(), mid)?;
        // SAFETY: `self` is valid ASCII, so any subslice of `self` is valid ASCII.
        Some(unsafe {
            (
                AsciiStr::from_bytes_unchecked(a),
                AsciiStr::from_bytes_unchecked(b),
            )
        })
    }

    fn strip_ascii_prefix(&self, prefix: &str) -> Option<&Self> {
        let rest = <[u8]>::strip_prefix(self.as_bytes(), prefix.as_bytes())?;
        // SAFETY: `self` is valid ASCII, so any subslice of `self` is valid ASCII.
        Some(unsafe { AsciiStr::from_bytes_unchecked(rest) })
    }

    fn split_once_ascii(&self, sep: u8) -> Option<(&Self, &Self)> {
        let (a, b) = self.as_bytes().split_once_ascii(sep)?;
        // SAFETY: `self` is valid ASCII, so any subslice of `self` is valid ASCII.
        Some(unsafe {
            (
                AsciiStr::from_bytes_unchecked(a),
                AsciiStr::from_bytes_unchecked(b),
            )
        })
    }

    fn rsplit_once_ascii(&self, sep: u8) -> Option<(&Self, &Self)> {
        let (a, b) = self.as_bytes().rsplit_once_ascii(sep)?;
        // SAFETY: `self` is valid ASCII, so any subslice of `self` is valid ASCII.
        Some(unsafe {
            (
                AsciiStr::from_bytes_unchecked(a),
                AsciiStr::from_bytes_unchecked(b),
            )
        })
    }

    fn trim_whitespace(&self) -> &Self {
        // SAFETY: `self` is valid ASCII, so any subslice of `self` is valid ASCII.
        unsafe { AsciiStr::from_bytes_unchecked(self.as_bytes().trim_ascii()) }
    }

    fn trim_start_whitespace(&self) -> &Self {
        // SAFETY: `self` is valid ASCII, so any subslice of `self` is valid ASCII.
        unsafe { AsciiStr::from_bytes_unchecked(self.as_bytes().trim_ascii_start()) }
    }

    fn trim_start_whitespace_or_semicolon(&self) -> &Self {
        // SAFETY: `self` is valid ASCII, so any subslice of `self` is valid ASCII.
        unsafe {
            AsciiStr::from_bytes_unchecked(self.as_bytes().trim_start_whitespace_or_semicolon())
        }
    }

    fn contains_whitespace(&self) -> bool {
        self.as_bytes().contains_whitespace()
    }

    fn next_whitespace_word(&self) -> Option<(&Self, &Self)> {
        let (a, b) = self.as_bytes().next_whitespace_word()?;
        // SAFETY: `self` is valid ASCII, so any subslice of `self` is valid ASCII.
        Some(unsafe {
            (
                AsciiStr::from_bytes_unchecked(a),
                AsciiStr::from_bytes_unchecked(b),
            )
        })
    }
}

pub(crate) struct SplitAscii<'a, S: ?Sized> {
    rest: Option<&'a S>,
    sep: u8,
}

impl<'a, S: ?Sized> SplitAscii<'a, S> {
    pub(crate) const fn new(slice: &'a S, sep: u8) -> Self {
        Self {
            rest: Some(slice),
            sep,
        }
    }
}

impl<'a, S: UaSlice + ?Sized> Iterator for SplitAscii<'a, S> {
    type Item = &'a S;

    fn next(&mut self) -> Option<Self::Item> {
        let rest = self.rest?;
        if let Some((head, tail)) = rest.split_once_ascii(self.sep) {
            self.rest = Some(tail);
            Some(head)
        } else {
            self.rest = None;
            Some(rest)
        }
    }
}

pub(crate) struct SplitWhitespace<'a, S: ?Sized> {
    rest: &'a S,
}

impl<'a, S: ?Sized> SplitWhitespace<'a, S> {
    pub(crate) const fn new(slice: &'a S) -> Self {
        Self { rest: slice }
    }
}

impl<'a, S: UaSlice + ?Sized> Iterator for SplitWhitespace<'a, S> {
    type Item = &'a S;

    fn next(&mut self) -> Option<Self::Item> {
        let (word, rest) = self.rest.next_whitespace_word()?;
        self.rest = rest;
        Some(word)
    }
}
