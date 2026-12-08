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
}

pub(crate) fn trim_ascii_whitespace<S: UaSlice + ?Sized>(s: &S) -> &S {
    let bytes = s.as_bytes();
    let Some(start) = bytes.iter().position(|b| !b.is_ascii_whitespace()) else {
        return S::EMPTY;
    };
    let Some(end_rev) = bytes.iter().rposition(|b| !b.is_ascii_whitespace()) else {
        return S::EMPTY;
    };
    let Some((_, from_start)) = s.split_at_checked(start) else {
        return S::EMPTY;
    };
    let len = end_rev.saturating_sub(start).saturating_add(1);
    from_start
        .split_at_checked(len)
        .map_or(from_start, |(trimmed, _)| trimmed)
}

pub(crate) fn trim_start_ascii_whitespace<S: UaSlice + ?Sized>(s: &S) -> &S {
    match s.as_bytes().iter().position(|b| !b.is_ascii_whitespace()) {
        Some(start) => s.split_at_checked(start).map_or(S::EMPTY, |(_, rest)| rest),
        None => S::EMPTY,
    }
}

pub(crate) fn trim_start_ascii_whitespace_or_semicolon<S: UaSlice + ?Sized>(s: &S) -> &S {
    match s
        .as_bytes()
        .iter()
        .position(|&b| !(b.is_ascii_whitespace() || b == b';'))
    {
        Some(start) => s.split_at_checked(start).map_or(S::EMPTY, |(_, rest)| rest),
        None => S::EMPTY,
    }
}

pub(crate) fn contains_ascii_whitespace<S: UaSlice + ?Sized>(s: &S) -> bool {
    s.as_bytes().iter().any(u8::is_ascii_whitespace)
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
        let trimmed = trim_start_ascii_whitespace(self.rest);
        if trimmed.as_bytes().is_empty() {
            return None;
        }
        match trimmed.as_bytes().iter().position(u8::is_ascii_whitespace) {
            Some(idx) => {
                let (word, rest) = trimmed.split_at_checked(idx)?;
                self.rest = rest;
                Some(word)
            }
            None => {
                self.rest = S::EMPTY;
                Some(trimmed)
            }
        }
    }
}
