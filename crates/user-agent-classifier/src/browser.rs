#[cfg(feature = "serde")]
use serde::Serialize;

use super::BrowserName;

/**
Browser name and version parsed from a `User-Agent` string.
*/
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "serde", derive(Serialize))]
pub struct Browser<S> {
    pub name: BrowserName<S>,
    #[cfg_attr(feature = "serde", serde(skip_serializing_if = "Option::is_none"))]
    pub version: Option<(u16, u16, u16)>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub(super) enum BrowserPrecedence {
    Fallback,
    Specific,
    Bot,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) struct BrowserCandidate<S> {
    pub browser: Browser<S>,
    pub precedence: BrowserPrecedence,
}

impl<S> BrowserCandidate<S> {
    #[cfg(test)]
    pub(super) const fn new(browser: Browser<S>, precedence: BrowserPrecedence) -> Self {
        Self {
            browser,
            precedence,
        }
    }
}

pub(super) fn set_browser_candidate<S>(
    slot: &mut Option<BrowserCandidate<S>>,
    browser: Browser<S>,
    precedence: BrowserPrecedence,
) {
    if slot
        .as_ref()
        .is_none_or(|existing| precedence >= existing.precedence)
    {
        *slot = Some(BrowserCandidate {
            browser,
            precedence,
        });
    }
}

pub(super) fn set_browser_candidate_if_higher<S>(
    slot: &mut Option<BrowserCandidate<S>>,
    browser: Browser<S>,
    precedence: BrowserPrecedence,
) {
    if slot
        .as_ref()
        .is_none_or(|existing| precedence > existing.precedence)
    {
        *slot = Some(BrowserCandidate {
            browser,
            precedence,
        });
    }
}
