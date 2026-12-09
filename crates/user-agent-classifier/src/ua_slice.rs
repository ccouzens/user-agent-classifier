/**
Slice types accepted by [`parse`](crate::parse) and stored in
[`Browser::name`](crate::Browser::name).

Implemented for `&str` and `&[u8]`.
*/
pub trait UaSlice: Copy {
    fn empty() -> Self;
    fn from_ascii_literal(s: &'static str) -> Self;
    fn as_bytes(&self) -> &[u8];
    fn split_at_checked(self, mid: usize) -> Option<(Self, Self)>;
    fn strip_ascii_prefix(self, prefix: &str) -> Option<Self>;
    fn split_once_ascii(self, sep: u8) -> Option<(Self, Self)>;
    fn rsplit_once_ascii(self, sep: u8) -> Option<(Self, Self)>;
}

impl UaSlice for &str {
    fn empty() -> Self {
        ""
    }

    fn from_ascii_literal(s: &'static str) -> Self {
        s
    }

    fn as_bytes(&self) -> &[u8] {
        str::as_bytes(self)
    }

    fn split_at_checked(self, mid: usize) -> Option<(Self, Self)> {
        str::split_at_checked(self, mid)
    }

    fn strip_ascii_prefix(self, prefix: &str) -> Option<Self> {
        str::strip_prefix(self, prefix)
    }

    fn split_once_ascii(self, sep: u8) -> Option<(Self, Self)> {
        if sep.is_ascii() {
            str::split_once(self, sep as char)
        } else {
            None
        }
    }

    fn rsplit_once_ascii(self, sep: u8) -> Option<(Self, Self)> {
        if sep.is_ascii() {
            str::rsplit_once(self, sep as char)
        } else {
            None
        }
    }
}

impl UaSlice for &[u8] {
    fn empty() -> Self {
        b""
    }

    fn from_ascii_literal(s: &'static str) -> Self {
        s.as_bytes()
    }

    fn as_bytes(&self) -> &[u8] {
        self
    }

    fn split_at_checked(self, mid: usize) -> Option<(Self, Self)> {
        <[u8]>::split_at_checked(self, mid)
    }

    fn strip_ascii_prefix(self, prefix: &str) -> Option<Self> {
        <[u8]>::strip_prefix(self, prefix.as_bytes())
    }

    fn split_once_ascii(self, sep: u8) -> Option<(Self, Self)> {
        let idx = self.iter().position(|&b| b == sep)?;
        let (head, tail) = <[u8]>::split_at_checked(self, idx)?;
        let (_, rest) = <[u8]>::split_at_checked(tail, 1)?;
        Some((head, rest))
    }

    fn rsplit_once_ascii(self, sep: u8) -> Option<(Self, Self)> {
        let idx = self.iter().rposition(|&b| b == sep)?;
        let (head, tail) = <[u8]>::split_at_checked(self, idx)?;
        let (_, rest) = <[u8]>::split_at_checked(tail, 1)?;
        Some((head, rest))
    }
}

pub(crate) fn trim_ascii_whitespace<S: UaSlice>(s: S) -> S {
    let bytes = s.as_bytes();
    let Some(start) = bytes.iter().position(|b| !b.is_ascii_whitespace()) else {
        return S::empty();
    };
    let Some(end_rev) = bytes.iter().rposition(|b| !b.is_ascii_whitespace()) else {
        return S::empty();
    };
    let Some((_, from_start)) = s.split_at_checked(start) else {
        return S::empty();
    };
    let len = end_rev.saturating_sub(start).saturating_add(1);
    from_start
        .split_at_checked(len)
        .map_or(from_start, |(trimmed, _)| trimmed)
}

pub(crate) fn trim_start_ascii_whitespace<S: UaSlice>(s: S) -> S {
    match s.as_bytes().iter().position(|b| !b.is_ascii_whitespace()) {
        Some(start) => s
            .split_at_checked(start)
            .map_or_else(S::empty, |(_, rest)| rest),
        None => S::empty(),
    }
}

pub(crate) fn trim_start_ascii_whitespace_or_semicolon<S: UaSlice>(s: S) -> S {
    match s
        .as_bytes()
        .iter()
        .position(|&b| !(b.is_ascii_whitespace() || b == b';'))
    {
        Some(start) => s
            .split_at_checked(start)
            .map_or_else(S::empty, |(_, rest)| rest),
        None => S::empty(),
    }
}

pub(crate) fn contains_ascii_whitespace<S: UaSlice>(s: S) -> bool {
    s.as_bytes().iter().any(u8::is_ascii_whitespace)
}

mod split_ascii;
mod split_whitespace;

pub(crate) use split_ascii::SplitAscii;
pub(crate) use split_whitespace::SplitWhitespace;
