//! Parse the `Display` form of a [`Word`] back into a `Word`.
//!
//! `pm-core` prints an operator word as one of four shapes:
//!
//! | node | text |
//! | :--- | :--- |
//! | `Atom(p)` | `Ap(2)` |
//! | `Composite(l, r)` | `(Ap(2) + Ap(3))` |
//! | `Successor(x)` | `succ(Ap(2))` |
//! | `StratumBoundary(x)` | `boundary(Ap(2))` |
//!
//! Parsing that back is what makes `SerializableWord` lossless. The earlier
//! version returned a fixed `Word::Atom(2)` regardless of input, so a
//! round-tripped word was silently a different word and nothing failed.
//!
//! Atoms are **not** validated for primality on this path. `pm-core` keeps
//! `Word::Atom(u64)` unvalidated on purpose so that `L0_07_PrimeOneForbidden`
//! and `L0_08_PrimeOneForbidden` stay reachable and testable. Rejecting a
//! composite here would make an ill-formed word un-representable and push the
//! check to the wrong layer. The gate decides legality; this decides shape.
//!
//! The layering is deliberate and the boundary is worth stating plainly,
//! because it looks like a missing check and is not. Three consequences follow:
//!
//! 1. A word with a composite atom parses and round-trips cleanly.
//! 2. `Word::Atom(4)` is representable, and every consumer of that
//!    representation must carry its own legality check.
//! 3. A codec test asserting round-trip fidelity is therefore not evidence that
//!    a word is lawful, and must not be read as such.
//!
//! The alternative was rejected: validating primality here would make the
//! codec a gate, and the gate is downstream. A codec that refuses `Ap(4)`
//! cannot be used to construct the test case that proves
//! `L0_07_PrimeOneForbidden` fires, so the invariant would be untestable in
//! this crate and its coverage would be asserted rather than demonstrated.
//!
//! # Build configuration
//!
//! This module is compiled unconditionally. There is no Cargo feature gating
//! it, and the rationale is that a feature flag on a serialization path
//! creates a build in which a round-trip silently degrades to something else,
//! and the degradation is invisible at the call site. The only sound way to
//! ship this code is always-on. Rollout and rollback, if ever needed, belong to
//! the binary and the release process, not to a compile-time switch in the
//! type system.
//!
//! # Design context
//!
//! The dual-representation principle this implements is recorded in
//! `docs/adr/completed/ADR_PM_AGENT_006_Dual_Representation_Principle_v1.0.md`.
//! That ADR states the principle and derives the shadow twins; it does not
//! specify this parser, and the two decisions recorded above were not made
//! there. The link is one-way on purpose: a reader who arrives at the design
//! context from the code should find it, and no reader needs to leave the ADR
//! to implement it.

use pm_core::moc::Word;
use std::fmt;

/// Maximum constructor nesting accepted by [`parse_word`].
///
/// `parse_expr` and `parse_unary` are mutually recursive, so depth is bounded
/// by the call stack. A hostile or corrupt word such as
/// `succ(succ(succ(...)))` a few hundred thousand deep exhausts the stack and
/// aborts the process. A stack overflow is not a `Result` and not a panic: it
/// cannot be caught, and it takes down every other thread in the process. The
/// bound turns that into a refusal.
///
/// The limit is set well above any word a human or a gate would produce. Atom
/// indices are primes; the operator words in the gate vocabulary are a handful
/// of nodes deep. 256 leaves three orders of magnitude of headroom while
/// keeping the worst case inside a small stack frame budget.
///
/// It is a constant rather than a setting, and that is a considered refusal of
/// configurability. This is a safety limit on untrusted input, so the bound is
/// a property of the parser rather than of the deployment. A knob would let a
/// runner that sets it wrong sit there looking correct, which is the same class
/// of defect as the `rules_evaluated` metadata that named the wrong list: a
/// control that reports a value without constraining the behaviour. Changing
/// the bound should be a reviewed edit to this file, with the tests below
/// updated in the same commit.
pub const MAX_DEPTH: usize = 256;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum WordParseError {
    /// Input ended while a constructor was still open.
    UnexpectedEof { at: usize },
    /// A character that cannot begin any constructor.
    UnexpectedChar { found: char, at: usize },
    /// A constructor keyword that is not one of the four.
    UnknownConstructor { found: String, at: usize },
    /// A parenthesised group with no `+` and no single-argument keyword.
    MalformedGroup { at: usize },
    /// An integer that does not fit `u64`.
    IntegerOverflow { found: String },
    /// Trailing input after a complete word.
    TrailingInput { at: usize },
    /// Nesting exceeded [`MAX_DEPTH`].
    TooDeep { at: usize, depth: usize },
}

impl fmt::Display for WordParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            WordParseError::UnexpectedEof { at } => {
                write!(f, "input ended inside a constructor at byte {at}")
            }
            WordParseError::UnexpectedChar { found, at } => {
                write!(f, "unexpected character {found:?} at byte {at}")
            }
            WordParseError::UnknownConstructor { found, at } => {
                write!(f, "unknown constructor {found:?} at byte {at}")
            }
            WordParseError::MalformedGroup { at } => {
                write!(f, "group is neither a single-argument constructor nor a `+` composite, at byte {at}")
            }
            WordParseError::IntegerOverflow { found } => {
                write!(f, "atom index {found:?} does not fit u64")
            }
            WordParseError::TrailingInput { at } => {
                write!(f, "trailing input after a complete word at byte {at}")
            }
            WordParseError::TooDeep { at, depth } => {
                write!(f, "nesting depth {depth} exceeds the limit of {MAX_DEPTH} at byte {at}")
            }
        }
    }
}

impl std::error::Error for WordParseError {}

/// Parse a complete word. Rejects trailing input.
///
/// Surrounding whitespace is permitted; whitespace between tokens is skipped by
/// the parser. Anything after the word other than whitespace is an error, so a
/// truncated or doubled string is refused instead of yielding the first word.
pub fn parse_word(s: &str) -> Result<Word, WordParseError> {
    let mut p = Parser { bytes: s.as_bytes(), pos: 0, depth: 0 };
    let word = p.parse_expr()?;
    p.skip_ws();
    if p.pos != p.bytes.len() {
        return Err(WordParseError::TrailingInput { at: p.pos });
    }
    Ok(word)
}

struct Parser<'a> {
    bytes: &'a [u8],
    pos: usize,
    depth: usize,
}

impl<'a> Parser<'a> {
    fn peek(&self) -> Option<u8> {
        self.bytes.get(self.pos).copied()
    }

    fn skip_ws(&mut self) {
        while matches!(self.peek(), Some(b' ' | b'\t' | b'\n' | b'\r')) {
            self.pos += 1;
        }
    }

    fn eat(&mut self, b: u8) -> bool {
        if self.peek() == Some(b) {
            self.pos += 1;
            true
        } else {
            false
        }
    }

    /// `Ap(n)` — the only integer-bearing form.
    fn parse_atom(&mut self) -> Result<Word, WordParseError> {
        let start = self.pos;
        if !self.eat(b'A') || !self.eat(b'p') {
            self.pos = start;
            return Err(self.no_constructor());
        }
        self.skip_ws();
        if !self.eat(b'(') {
            return Err(self.no_constructor());
        }
        self.skip_ws();

        let num_start = self.pos;
        while matches!(self.peek(), Some(b'0'..=b'9')) {
            self.pos += 1;
        }
        if self.pos == num_start {
            return Err(WordParseError::UnexpectedChar {
                found: self.peek().map(char::from).unwrap_or('\0'),
                at: self.pos,
            });
        }
        let digits = std::str::from_utf8(&self.bytes[num_start..self.pos]).expect("ascii digits");
        let n: u64 = digits
            .parse()
            .map_err(|_| WordParseError::IntegerOverflow { found: digits.to_string() })?;

        self.skip_ws();
        if !self.eat(b')') {
            return Err(WordParseError::UnexpectedEof { at: self.pos });
        }
        Ok(Word::Atom(n))
    }

    /// `keyword(x)`
    fn parse_unary(&mut self, keyword: &str, wrap: fn(Box<Word>) -> Word) -> Result<Word, WordParseError> {
        self.pos += keyword.len();
        self.skip_ws();
        if !self.eat(b'(') {
            return Err(WordParseError::UnexpectedEof { at: self.pos });
        }
        let inner = self.parse_expr()?;
        self.skip_ws();
        if !self.eat(b')') {
            return Err(WordParseError::UnexpectedEof { at: self.pos });
        }
        Ok(wrap(Box::new(inner)))
    }

    /// Which unary constructor, if any, starts here?
    fn peek_keyword(&self) -> Option<&'static str> {
        if self.bytes[self.pos..].starts_with(b"succ") {
            Some("succ")
        } else if self.bytes[self.pos..].starts_with(b"boundary") {
            Some("boundary")
        } else {
            None
        }
    }

    /// Depth-guarded entry to the recursive grammar.
    ///
    /// The depth counter is decremented on every path, including the `?` exits
    /// of the inner body, so an aborted parse does not leak a raised depth into
    /// a later sibling parse.
    fn parse_expr(&mut self) -> Result<Word, WordParseError> {
        if self.depth >= MAX_DEPTH {
            return Err(WordParseError::TooDeep { at: self.pos, depth: self.depth });
        }
        self.depth += 1;
        let parsed = self.parse_expr_inner();
        self.depth -= 1;
        parsed
    }

    fn parse_expr_inner(&mut self) -> Result<Word, WordParseError> {
        self.skip_ws();

        if let Some(kw) = self.peek_keyword() {
            return if kw == "succ" {
                self.parse_unary("succ", Word::Successor)
            } else {
                self.parse_unary("boundary", Word::StratumBoundary)
            };
        }

        if self.bytes[self.pos..].starts_with(b"Ap") {
            return self.parse_atom();
        }

        if self.eat(b'(') {
            let left = self.parse_expr()?;
            self.skip_ws();
            if self.eat(b'+') {
                let right = self.parse_expr()?;
                self.skip_ws();
                if !self.eat(b')') {
                    return Err(WordParseError::UnexpectedEof { at: self.pos });
                }
                return Ok(Word::Composite(Box::new(left), Box::new(right)));
            }
            if self.eat(b')') {
                return Ok(left);
            }
            return Err(WordParseError::MalformedGroup { at: self.pos });
        }

        Err(self.no_constructor())
    }

    fn no_constructor(&self) -> WordParseError {
        match self.bytes.get(self.pos) {
            None => WordParseError::UnexpectedEof { at: self.pos },
            Some(_) => WordParseError::UnknownConstructor {
                found: String::from_utf8_lossy(
                    self.bytes
                        .get(self.pos..(self.pos + 8).min(self.bytes.len()))
                        .unwrap_or_default(),
                )
                .into_owned(),
                at: self.pos,
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use pm_core::moc::Ap;

    fn roundtrip(w: Word) {
        let text = w.to_string();
        let back = parse_word(&text).unwrap_or_else(|e| panic!("parse {text:?}: {e}"));
        assert_eq!(w, back, "round-trip changed the word via {text:?}");
        assert_eq!(back.to_string(), text, "second render differs");
    }

    #[test]
    fn atom_round_trips() {
        roundtrip(Ap(2));
        roundtrip(Ap(1_000_000_007));
    }

    #[test]
    fn composite_round_trips() {
        roundtrip(Ap(2).compose(Ap(3)));
        roundtrip(Ap(2).compose(Ap(3)).compose(Ap(5)));
    }

    #[test]
    fn successor_and_boundary_round_trip() {
        roundtrip(Ap(2).successor());
        roundtrip(Ap(2).boundary());
        roundtrip(Ap(2).boundary().compose(Ap(3).successor()));
    }

    #[test]
    fn composite_atoms_are_not_rejected() {
        // Primality is the gate's job, not the parser's. Rejecting here would
        // make L0_07/L0_08 unreachable.
        assert_eq!(parse_word("Ap(4)").unwrap(), Word::Atom(4));
        assert_eq!(parse_word("Ap(0)").unwrap(), Word::Atom(0));
        assert_eq!(parse_word("Ap(1)").unwrap(), Word::Atom(1));
    }

    #[test]
    fn whitespace_is_tolerated() {
        assert_eq!(parse_word(" Ap(2) ").unwrap(), Ap(2));
        assert_eq!(parse_word("( Ap(2) + Ap(3) )").unwrap(), Ap(2).compose(Ap(3)));
    }

    #[test]
    fn malformed_input_is_refused_rather_than_defaulted() {
        // The point of the fix: none of these may return a word.
        for bad in [
            "",
            "(",
            "(Ap(2) + ",
            "Ap(",
            "Ap()",
            "succ(",
            "nonsense(2)",
            "Ap(2) Ap(3)",
            "Ap(99999999999999999999999999)",
        ] {
            assert!(
                parse_word(bad).is_err(),
                "expected {bad:?} to be refused, got {:?}",
                parse_word(bad)
            );
        }
    }
}

#[cfg(test)]
mod serde_tests {
    use super::*;
    use crate::types::SerializableWord;
    use pm_core::moc::Ap;
    use proptest::prelude::*;

    /// Builds arbitrary words from a small set of atoms so the generator
    /// terminates in bounded time while still reaching every constructor and
    /// nesting combination that the grammar admits.
    fn arb_word() -> impl Strategy<Value = Word> {
        let leaf = prop::sample::select(vec![Ap(2), Ap(3), Ap(5), Ap(7), Ap(11)])
            .prop_map(|w| w);

        leaf.prop_recursive(4, 24, 3, |inner| {
            prop_oneof![
                (inner.clone(), inner.clone()).prop_map(|(l, r)| l.compose(r)),
                inner.clone().prop_map(Word::successor),
                inner.prop_map(Word::boundary),
            ]
        })
    }

    proptest! {
        #[test]
        fn any_word_round_trips_through_json(w in arb_word()) {
            let wrapped = SerializableWord(w.clone());
            let json = serde_json::to_string(&wrapped).unwrap();
            let back: SerializableWord = serde_json::from_str(&json).unwrap();
            prop_assert_eq!(back.0, w);
        }

        #[test]
        fn render_is_stable_across_a_round_trip(w in arb_word()) {
            let once = w.to_string();
            let twice = parse_word(&once).unwrap().to_string();
            prop_assert_eq!(once, twice);
        }
    }

    #[test]
    fn a_corrupted_string_is_refused_not_defaulted() {
        // The regression this whole module exists for: a plausible-looking but
        // unparseable word must not come back as some other word.
        for bad in ["", "Ap()", "()", "succ()", "Ap(2)+", "((Ap(2))", "Ap(2))"] {
            let json = serde_json::to_string(bad).unwrap();
            let parsed: Result<SerializableWord, _> = serde_json::from_str(&json);
            assert!(parsed.is_err(), "expected {bad:?} to be refused, got {parsed:?}");
        }
    }
}

#[cfg(test)]
mod limit_tests {
    use super::{parse_word, WordParseError, MAX_DEPTH};

    fn nest(keyword: &str, depth: usize) -> String {
        let open = format!("{keyword}(");
        let mut s = String::with_capacity(open.len() * depth + 16);
        for _ in 0..depth {
            s.push_str(&open);
        }
        s.push_str("Ap(2)");
        for _ in 0..depth {
            s.push(')');
        }
        s
    }

    #[test]
    fn depth_just_under_the_limit_is_accepted() {
        // The bound must not be off by one in the refusing direction.
        let s = nest("succ", MAX_DEPTH - 1);
        assert!(parse_word(&s).is_ok(), "depth {} was wrongly refused", MAX_DEPTH - 1);
    }

    #[test]
    fn excessive_unary_nesting_is_refused_rather_than_overflowing_the_stack() {
        for keyword in ["succ", "boundary"] {
            let s = nest(keyword, 200_000);

            // The point of this test is a depth that would blow a real stack.
            // The first version built the same string with a repeated
            // `format!` in a loop, which is quadratic and took 63 seconds. The
            // rewrite is O(n) and produces a byte-identical input, so the
            // coverage is unchanged, but nothing pinned that. A future
            // refactor could shrink the depth and the test would still pass
            // while covering nothing. Pin the size so that cannot happen
            // quietly.
            assert_eq!(
                s.len(),
                200_000 * (keyword.len() + 2) + "Ap(2)".len(),
                "the test input must stay deep enough to overflow an unbounded parser"
            );

            // `at` is the byte offset reached before the refusal, which depends
            // on keyword length. Pinning it would pin an incidental detail; the
            // limit and the error kind are the contract.
            match parse_word(&s) {
                Err(WordParseError::TooDeep { depth, .. }) => {
                    assert_eq!(depth, MAX_DEPTH);
                }
                other => panic!("expected a depth refusal for {keyword}, got {other:?}"),
            }
        }
    }

    #[test]
    fn excessive_group_nesting_is_refused() {
        let s = format!("{}Ap(2){}", "(".repeat(200_000), ")".repeat(200_000));
        assert!(matches!(parse_word(&s), Err(WordParseError::TooDeep { .. })));
    }

    #[test]
    fn an_excessive_digit_run_is_refused_without_hanging() {
        // Distinct from depth: one enormous integer literal, no recursion.
        let s = format!("Ap({})", "9".repeat(100_000));
        assert!(matches!(
            parse_word(&s),
            Err(WordParseError::IntegerOverflow { .. })
        ));
    }

    #[test]
    fn a_refused_deep_parse_does_not_poison_the_next_parse() {
        // Depth must unwind on the error path, or a second call in the same
        // process would inherit a raised counter and refuse valid input.
        assert!(parse_word(&nest("succ", 10_000)).is_err());
        assert_eq!(parse_word("succ(Ap(2))"), Ok(pm_core::moc::Word::Successor(Box::new(
            pm_core::moc::Word::Atom(2)
        ))));
    }
}
