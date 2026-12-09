use super::UaSlice;

pub(crate) struct SplitAscii<S> {
    rest: Option<S>,
    sep: u8,
}

impl<S> SplitAscii<S> {
    pub(crate) const fn new(slice: S, sep: u8) -> Self {
        Self {
            rest: Some(slice),
            sep,
        }
    }
}

impl<S: UaSlice> Iterator for SplitAscii<S> {
    type Item = S;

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
