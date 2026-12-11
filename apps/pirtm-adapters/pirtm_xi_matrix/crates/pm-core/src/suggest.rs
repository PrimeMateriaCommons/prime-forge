//! Topological auto-complete suggestion engine.
//!
//! When a line is refused, the engine does not guess intent and does not
//! sample. It computes the prime-index edit distance from the offending token
//! to every anchor in the pre-verified adjacency graph, and returns the
//! geometrically nearest replacements with their exact distances.
//!
//! The prototype's `suggest_correction` was a hardcoded table that returned
//! "deploy web-service cluster" for any input containing "all". That is a
//! lookup, not a suggestion, and it had no relationship to the token that
//! actually failed. Distance here is `|p_target - p_candidate|`, computed on
//! the injective anchor map, so it is exact and platform-independent.

use serde::{Deserialize, Serialize};

use crate::lexicon::Class;

/// A single candidate replacement.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Suggestion {
    /// The proposed replacement token.
    pub token: String,
    /// The prime index it anchors to.
    pub prime: u64,
    /// Which metric [`Suggestion::distance`] is measured in. Never mixed.
    pub metric: Metric,
    /// Exact distance in [`Suggestion::metric`].
    pub distance: u64,
    /// Why this candidate was considered. Fixed vocabulary, part of the
    /// wire contract.
    pub reason: String,
    /// The class of the candidate, so a caller can tell an operator from a
    /// sector from a refusal.
    pub class: Class,
}

/// The unit a [`Suggestion::distance`] is measured in. Keeping it explicit
/// stops a character distance from being read as a prime-index distance.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Metric {
    /// `|p_target - p_candidate|`, the roadmap's prime-index distance.
    PrimeIndex,
    /// Byte edit distance over the lowercase token.
    Chars,
}

/// Why a candidate was returned.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Reason {
    /// Shares a prefix with the offending token.
    Prefix,
    /// Shares a suffix with the offending token.
    Suffix,
    /// Within the byte edit-distance bound of the offending token.
    Chars,
    /// Within the prime-index ball of the offending token.
    Ball,
    /// The expansive-prime replacement, offered when the refusal was L0_08.
    Retraction,
}

impl Reason {
    const fn as_str(self) -> &'static str {
        match self {
            Reason::Prefix => "prefix",
            Reason::Suffix => "suffix",
            Reason::Chars => "byte-distance",
            Reason::Ball => "prime-ball",
            Reason::Retraction => "retraction-substitute",
        }
    }
}

/// Maximum candidates returned.
pub const MAX_SUGGESTIONS: usize = 4;

/// The prime-index radius explored when no lexical affinity is found.
pub const DEFAULT_BALL: u64 = 24;

/// Maximum byte edit distance considered for an unindexed token. Small enough
/// that unrelated anchors are never proposed, large enough to catch a dropped
/// or doubled character.
pub const MAX_CHAR_DISTANCE: u64 = 2;

/// Byte edit distance. Exact, integer, and platform-independent.
///
/// Two-row dynamic program over bytes. `a` and `b` are already lowercase by the
/// time they reach here, so byte distance is a faithful proxy for character
/// distance on this input class.
pub fn byte_distance(a: &str, b: &str) -> u64 {
    let a = a.as_bytes();
    let b = b.as_bytes();
    if a == b {
        return 0;
    }
    if a.is_empty() {
        return b.len() as u64;
    }
    if b.is_empty() {
        return a.len() as u64;
    }
    let mut prev: Vec<u64> = (0..=b.len() as u64).collect();
    let mut cur: Vec<u64> = vec![0; b.len() + 1];
    for (i, &ca) in a.iter().enumerate() {
        cur[0] = i as u64 + 1;
        for (j, &cb) in b.iter().enumerate() {
            let cost = u64::from(ca != cb);
            cur[j + 1] = (prev[j] + cost).min(prev[j + 1] + 1).min(cur[j] + 1);
        }
        std::mem::swap(&mut prev, &mut cur);
    }
    prev[b.len()]
}

/// Accumulator for one `suggest` call. Kept as a struct so candidate insertion
/// has exactly one place that enforces deduplication and ranking.
struct Collected {
    items: Vec<Suggestion>,
    seen: std::collections::BTreeSet<String>,
    /// `(priority, distance, token)`. Priority is folded into the sort key so
    /// the retraction substitute cannot be truncated away by closer-in-distance
    /// ball candidates.
    rank: Vec<(usize, u64, String)>,
}

impl Collected {
    fn new() -> Self {
        Collected {
            items: Vec::new(),
            seen: std::collections::BTreeSet::new(),
            rank: Vec::new(),
        }
    }

    fn push(&mut self, c: &crate::lexicon::Anchor, reason: Reason, metric: Metric, dist: u64, priority: usize) {
        if self.seen.insert(c.token.clone()) {
            self.items.push(Suggestion {
                token: c.token.clone(),
                prime: c.prime,
                metric,
                distance: dist,
                reason: reason.as_str().to_string(),
                class: c.class,
            });
            self.rank.push((priority, dist, c.token.clone()));
        }
    }

    fn finish(mut self) -> Vec<Suggestion> {
        self.rank.sort();
        let mut sorted: Vec<Suggestion> = Vec::with_capacity(self.items.len());
        for (_, _, token) in &self.rank {
            if let Some(i) = self.items.iter().position(|s| &s.token == token) {
                sorted.push(self.items[i].clone());
            }
        }
        for s in self.items {
            if !sorted.iter().any(|x| x.token == s.token) {
                sorted.push(s);
            }
        }
        sorted.truncate(MAX_SUGGESTIONS);
        sorted
    }
}

/// Suggest replacements for an offending token.
///
/// `offending_prime` is `Some(p)` when the token was indexed but its class is
/// refused, e.g. an expansive token at `Ap(1)`. It is `None` for a genuinely
/// unindexed token, in which case distances are measured in bytes against the
/// anchor text instead of primes, and the reported metric says so.
///
/// `want_class`, when supplied, restricts candidates to one class. A verb
/// suggestion for a sector slot is noise.
pub fn suggest(
    lexicon: &crate::lexicon::Lexicon,
    offending: &str,
    offending_prime: Option<u64>,
    want_class: Option<Class>,
) -> Vec<Suggestion> {
    let cands: Vec<crate::lexicon::Anchor> = lexicon
        .by_prime()
        .into_iter()
        .filter(|c| want_class.map(|w| c.class == w).unwrap_or(true))
        .collect();

    let mut out = Collected::new();

    // An expansive refusal has a positive substitute: the retraction operator.
    // This is the roadmap's rule that retractions go through `revoke` and never
    // through a negation, expressed as a suggestion. Priority 0 so it survives
    // truncation.
    if offending_prime == Some(1) {
        for c in &cands {
            if c.class == Class::Verb && c.token == "revoke" {
                out.push(c, Reason::Retraction, Metric::PrimeIndex, c.prime.abs_diff(1), 0);
            }
        }
    }

    // Distance for a lexically-affine candidate. When the offending token is
    // indexed the roadmap's prime-index distance is authoritative; when it is
    // not, the only available distance is over the token text.
    let lexical = |c: &crate::lexicon::Anchor| -> (Metric, u64) {
        match offending_prime {
            Some(p) => (Metric::PrimeIndex, c.prime.abs_diff(p)),
            None => (Metric::Chars, byte_distance(offending, &c.token)),
        }
    };

    // Lexical affinity: prefix and suffix matches are the candidates a human
    // would reach for, and they are cheap to explain.
    for c in &cands {
        if c.token != offending && c.token.starts_with(offending) {
            let (m, d) = lexical(c);
            out.push(c, Reason::Prefix, m, d, 1);
        }
    }
    for c in &cands {
        if c.token != offending && c.token.ends_with(offending) {
            let (m, d) = lexical(c);
            out.push(c, Reason::Suffix, m, d, 1);
        }
    }

    // Prime-index ball. Exact distance on the injective canonical map.
    if let Some(p) = offending_prime {
        for c in &cands {
            let d = c.prime.abs_diff(p);
            if d <= DEFAULT_BALL && d > 0 {
                out.push(c, Reason::Ball, Metric::PrimeIndex, d, 2);
            }
        }
    }

    // Byte-distance fallback. This is the only signal available for a token
    // that is not in the lexicon at all, since it has no prime index.
    if offending_prime.is_none() {
        for c in &cands {
            if c.token == offending {
                continue;
            }
            let d = byte_distance(offending, &c.token);
            if d > 0 && d <= MAX_CHAR_DISTANCE {
                out.push(c, Reason::Chars, Metric::Chars, d, 3);
            }
        }
    }

    out.finish()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lexicon::Lexicon;

    fn lex() -> &'static Lexicon {
        Lexicon::embedded()
    }

    #[test]
    fn unindexed_token_gets_byte_distance_suggestions() {
        let s = suggest(lex(), "databse", None, None);
        assert!(!s.is_empty());
        assert_eq!(s[0].token, "database");
        assert_eq!(s[0].reason, "byte-distance");
        assert_eq!(s[0].metric, Metric::Chars);
        assert_eq!(s[0].distance, 1);
    }

    #[test]
    fn a_dropped_letter_is_one_byte_edit() {
        assert_eq!(byte_distance("databse", "database"), 1);
        assert_eq!(byte_distance("deploy", "deploy"), 0);
        assert_eq!(byte_distance("", "abc"), 3);
        assert_eq!(byte_distance("kitten", "sitting"), 3);
    }

    #[test]
    fn unindexed_token_reports_chars_not_primes() {
        let s = suggest(lex(), "databse", None, None);
        assert!(s.iter().all(|x| x.metric == Metric::Chars));
    }

    #[test]
    fn indexed_offender_reports_prime_index_distances() {
        let s = suggest(lex(), "web", Some(5), Some(Class::Sector));
        assert!(s.iter().all(|x| x.metric == Metric::PrimeIndex));
    }

    #[test]
    fn prefix_suggestion_fires() {
        let s = suggest(lex(), "data", None, None);
        assert!(s.iter().any(|x| x.token == "database"));
    }

    #[test]
    fn suggestions_can_be_restricted_to_a_class() {
        let s = suggest(lex(), "serv", None, Some(Class::Sector));
        assert!(s.iter().all(|x| x.class == Class::Sector));
    }

    #[test]
    fn an_expansive_token_gets_the_retraction_substitute() {
        let s = suggest(lex(), "all", Some(1), None);
        assert!(
            s.iter()
                .any(|x| x.token == "revoke" && x.reason == "retraction-substitute"),
            "{:?}",
            s
        );
    }

    #[test]
    fn distances_are_exact_and_non_negative() {
        let s = suggest(lex(), "web", Some(5), Some(Class::Sector));
        for x in &s {
            assert_eq!(x.distance, x.prime.abs_diff(5));
        }
    }

    #[test]
    fn suggestions_are_capped() {
        let s = suggest(lex(), "e", Some(7), None);
        assert!(s.len() <= MAX_SUGGESTIONS);
    }

    #[test]
    fn suggestion_is_deterministic() {
        let a = suggest(lex(), "databse", None, None);
        let b = suggest(lex(), "databse", None, None);
        assert_eq!(a, b);
    }

    #[test]
    fn every_suggestion_is_indexed() {
        for t in ["all", "not", "xyzzy", "serv", "data", "rep"] {
            for s in suggest(lex(), t, None, None) {
                assert!(
                    lex().resolve(&s.token).is_some(),
                    "{} suggested an unindexed token",
                    s.token
                );
            }
        }
    }
}
