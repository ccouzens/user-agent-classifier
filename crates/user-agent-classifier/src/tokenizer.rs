use super::ua_slice::{
    UaSlice, trim_start_ascii_whitespace, trim_start_ascii_whitespace_or_semicolon,
};

/**
A single zero-allocation token produced from a `User-Agent` string.
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum UaToken<S> {
    NameSepNumber { name: S, number: S },
    RoundBrackets(S),
    SquareBrackets(S),
    Other(S),
}

pub(super) struct Tokenizer<S> {
    rest: S,
}

impl<S> Tokenizer<S> {
    pub(super) const fn new(input: S) -> Self {
        Self { rest: input }
    }
}

impl<S: UaSlice> Iterator for Tokenizer<S> {
    type Item = UaToken<S>;

    fn next(&mut self) -> Option<Self::Item> {
        self.rest = trim_start_ascii_whitespace_or_semicolon(self.rest);
        if self.rest.as_bytes().is_empty() {
            return None;
        }

        if let Some(after_open) = self.rest.strip_ascii_prefix("(") {
            let (content, remaining) = split_round_brackets(after_open);
            self.rest = remaining;
            return Some(UaToken::RoundBrackets(content));
        }

        if let Some(after_open) = self.rest.strip_ascii_prefix("[") {
            let (content, remaining) = after_open
                .split_once_ascii(b']')
                .unwrap_or_else(|| (after_open, S::default()));
            if let Some(after_slash) = remaining.strip_ascii_prefix("/") {
                let (number, next_rest) = split_word(after_slash);
                if !content.as_bytes().is_empty()
                    && !content
                        .as_bytes()
                        .iter()
                        .any(|&b| matches!(b, b';' | b'/' | b' '))
                    && number.as_bytes().first().is_some_and(u8::is_ascii_digit)
                {
                    self.rest = next_rest;
                    return Some(UaToken::NameSepNumber {
                        name: content,
                        number,
                    });
                }
            }
            self.rest = remaining;
            return Some(UaToken::SquareBrackets(content));
        }

        if let Some((name, after_name)) =
            self.rest.split_at_checked("Valve/Steam HTTP Client".len())
            && name.as_bytes() == b"Valve/Steam HTTP Client"
            && let Some(after_ws) = after_name.strip_ascii_prefix(" ")
        {
            let (number, next_rest) = split_word(after_ws);
            if number.as_bytes().first().is_some_and(u8::is_ascii_digit)
                && !number.as_bytes().contains(&b'/')
            {
                self.rest = next_rest;
                return Some(UaToken::NameSepNumber { name, number });
            }
        }
        if let Some((name, after_name)) = self.rest.split_at_checked("Valve Steam Client".len())
            && name.as_bytes() == b"Valve Steam Client"
            && after_name
                .as_bytes()
                .first()
                .is_none_or(|&b| matches!(b, b' ' | b'\t' | b';' | b'(' | b'['))
        {
            self.rest = after_name;
            return Some(UaToken::Other(name));
        }

        let (word, rest) = split_word(self.rest);

        if let Some((name, number)) = word.rsplit_once_ascii(b'/') {
            if !name.as_bytes().is_empty()
                && !name.as_bytes().windows(3).any(|w| w == b"://")
                && number.as_bytes().first().is_some_and(u8::is_ascii_digit)
            {
                self.rest = rest;
                return Some(UaToken::NameSepNumber { name, number });
            }
        } else {
            let after_ws = trim_start_ascii_whitespace(rest);
            if !after_ws
                .as_bytes()
                .first()
                .is_some_and(|&b| matches!(b, b'(' | b'['))
            {
                let (number, next_rest) = split_word(after_ws);
                if number.as_bytes().first().is_some_and(u8::is_ascii_digit)
                    && !number.as_bytes().contains(&b'/')
                {
                    self.rest = next_rest;
                    return Some(UaToken::NameSepNumber { name: word, number });
                }
            }
        }

        self.rest = rest;
        Some(UaToken::Other(word))
    }
}

fn split_round_brackets<S: UaSlice>(after_open: S) -> (S, S) {
    let mut depth = 1usize;
    for (idx, &b) in after_open.as_bytes().iter().enumerate() {
        match b {
            b'(' => depth = depth.saturating_add(1),
            b')' => {
                depth = depth.saturating_sub(1);
                if depth == 0 {
                    if let Some((content, with_close)) = after_open.split_at_checked(idx)
                        && let Some(remaining) = with_close.strip_ascii_prefix(")")
                    {
                        return (content, remaining);
                    }
                    break;
                }
            }
            _ => {}
        }
    }
    (after_open, S::default())
}

fn split_word<S: UaSlice>(s: S) -> (S, S) {
    if let Some(end) = s
        .as_bytes()
        .iter()
        .position(|&b| matches!(b, b' ' | b'\t' | b';' | b'(' | b'['))
        && let Some(pair) = s.split_at_checked(end)
    {
        return pair;
    }
    (s, S::default())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{vec, vec::Vec};

    #[test]
    fn test_tokenize_chrome_mobile() {
        let ua = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36";
        let tokens: Vec<_> = Tokenizer::new(ua).collect();
        assert_eq!(
            tokens,
            vec![
                UaToken::NameSepNumber {
                    name: "Mozilla",
                    number: "5.0",
                },
                UaToken::RoundBrackets("Linux; Android 10; K"),
                UaToken::NameSepNumber {
                    name: "AppleWebKit",
                    number: "537.36",
                },
                UaToken::RoundBrackets("KHTML, like Gecko"),
                UaToken::NameSepNumber {
                    name: "Chrome",
                    number: "157.0.0.0",
                },
                UaToken::Other("Mobile"),
                UaToken::NameSepNumber {
                    name: "Safari",
                    number: "537.36",
                },
            ]
        );
    }

    #[test]
    fn test_tokenize_facebook_with_spaces_in_brackets() {
        let ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A3354 [FBAN/Messenger for iOS;FBAV/514.0.0.47.102;FBCR/Life Wireless;]";
        let tokens: Vec<_> = Tokenizer::new(ua).collect();
        assert_eq!(
            tokens,
            vec![
                UaToken::NameSepNumber {
                    name: "Mozilla",
                    number: "5.0",
                },
                UaToken::RoundBrackets("iPhone; CPU iPhone OS 18_0 like Mac OS X"),
                UaToken::NameSepNumber {
                    name: "AppleWebKit",
                    number: "605.1.15",
                },
                UaToken::RoundBrackets("KHTML, like Gecko"),
                UaToken::NameSepNumber {
                    name: "Mobile",
                    number: "22A3354",
                },
                UaToken::SquareBrackets(
                    "FBAN/Messenger for iOS;FBAV/514.0.0.47.102;FBCR/Life Wireless;"
                ),
            ]
        );
    }

    #[test]
    fn test_tokenize_instagram_space_number() {
        let ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 360.0.0.0 (iPhone16,1; iOS 18_0)";
        let tokens: Vec<_> = Tokenizer::new(ua).collect();
        assert_eq!(
            tokens,
            vec![
                UaToken::NameSepNumber {
                    name: "Mozilla",
                    number: "5.0",
                },
                UaToken::RoundBrackets("iPhone; CPU iPhone OS 18_0 like Mac OS X"),
                UaToken::NameSepNumber {
                    name: "AppleWebKit",
                    number: "605.1.15",
                },
                UaToken::RoundBrackets("KHTML, like Gecko"),
                UaToken::NameSepNumber {
                    name: "Mobile",
                    number: "15E148",
                },
                UaToken::NameSepNumber {
                    name: "Instagram",
                    number: "360.0.0.0",
                },
                UaToken::RoundBrackets("iPhone16,1; iOS 18_0"),
            ]
        );
    }

    #[test]
    fn test_tokenize_nested_round_brackets() {
        let ua = "Mozilla/5.0 (Linux; Android 11; moto g(7) power Build/QPO30.52-29; wv) AppleWebKit/537.36";
        let tokens: Vec<_> = Tokenizer::new(ua).collect();
        assert_eq!(
            tokens,
            vec![
                UaToken::NameSepNumber {
                    name: "Mozilla",
                    number: "5.0",
                },
                UaToken::RoundBrackets("Linux; Android 11; moto g(7) power Build/QPO30.52-29; wv"),
                UaToken::NameSepNumber {
                    name: "AppleWebKit",
                    number: "537.36",
                },
            ]
        );
    }

    #[test]
    fn test_tokenize_multi_slash() {
        let ua = "Chrome/135.0.7049.79 XiaoMi/MiuiBrowser/14.67.2-gn +https://example.com/123";
        let tokens: Vec<_> = Tokenizer::new(ua).collect();
        assert_eq!(
            tokens,
            vec![
                UaToken::NameSepNumber {
                    name: "Chrome",
                    number: "135.0.7049.79",
                },
                UaToken::NameSepNumber {
                    name: "XiaoMi/MiuiBrowser",
                    number: "14.67.2-gn",
                },
                UaToken::Other("+https://example.com/123"),
            ]
        );
    }

    #[test]
    fn test_tokenize_bracketed_name_slash_number() {
        let ua = "Mobile/15E148 [LinkedInApp]/9.32.5794 [SuperhumanProxy]/1.0 (comment)";
        let tokens: Vec<_> = Tokenizer::new(ua).collect();
        assert_eq!(
            tokens,
            vec![
                UaToken::NameSepNumber {
                    name: "Mobile",
                    number: "15E148",
                },
                UaToken::NameSepNumber {
                    name: "LinkedInApp",
                    number: "9.32.5794",
                },
                UaToken::NameSepNumber {
                    name: "SuperhumanProxy",
                    number: "1.0",
                },
                UaToken::RoundBrackets("comment"),
            ]
        );
    }

    #[test]
    fn test_tokenize_semicolon_separated_tokens() {
        let ua =
            "Safari/604.1 [FBAN/FBIOS;FBAV/588.1.0.66.71];FBNV/1; compatible; OAI-SearchBot/1.4;";
        let tokens: Vec<_> = Tokenizer::new(ua).collect();
        assert_eq!(
            tokens,
            vec![
                UaToken::NameSepNumber {
                    name: "Safari",
                    number: "604.1",
                },
                UaToken::SquareBrackets("FBAN/FBIOS;FBAV/588.1.0.66.71"),
                UaToken::NameSepNumber {
                    name: "FBNV",
                    number: "1",
                },
                UaToken::Other("compatible"),
                UaToken::NameSepNumber {
                    name: "OAI-SearchBot",
                    number: "1.4",
                },
            ]
        );
    }
}
