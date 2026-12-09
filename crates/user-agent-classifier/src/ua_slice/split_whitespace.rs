use super::{UaSlice, trim_start_ascii_whitespace};

pub(crate) struct SplitWhitespace<S> {
    rest: S,
}

impl<S> SplitWhitespace<S> {
    pub(crate) const fn new(slice: S) -> Self {
        Self { rest: slice }
    }
}

impl<S: UaSlice> Iterator for SplitWhitespace<S> {
    type Item = S;

    fn next(&mut self) -> Option<Self::Item> {
        let trimmed = trim_start_ascii_whitespace(self.rest);
        if trimmed.as_bytes().is_empty() {
            return None;
        }
        if let Some(idx) = trimmed.as_bytes().iter().position(u8::is_ascii_whitespace) {
            let (word, rest) = trimmed.split_at_checked(idx)?;
            self.rest = rest;
            Some(word)
        } else {
            self.rest = S::default();
            Some(trimmed)
        }
    }
}
