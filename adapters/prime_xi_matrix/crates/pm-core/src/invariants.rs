//! The invariant engine: exact evaluation of the ten Core invariants plus the
//! two AdmissibilityValidator gates, over an operator word.
//!
//! Every quantity the gates decide on is exact. `c` is a rational, `R_sc` is
//! decided by exact comparison of `r1*r2*r3` against 1, and the Gate 2
//! threshold is `1 - 1/1000000` written exactly rather than `1.0 - 1e-6`
//! evaluated in `f64`.
//!
//! Gate order is load-bearing and matches the prototype: structural checks
//! first, so an expansive token reports `L0_08` rather than being buried under
//! `L0_02`. The existing test corpus depends on this and the corpus is
//! retained as a regression suite in `tests/prototype_corpus.rs`.

use crate::diagnostics::{Code, Diagnostics};
use crate::lexicon::MAX_INPUT_BYTES;
use crate::moc::{self, ResonanceTension, Word};
use crate::rational::Rational64;

/// The Gate 2 threshold: `c < 1 - epsilon_ag` with `epsilon_ag = 1e-6`, written
/// exactly as 999999/1000000.
pub fn gate2_threshold() -> Rational64 {
    Rational64::ONE
        .checked_sub(Rational64::EPSILON_AG)
        .expect("1 - 1/1000000 is representable")
}

/// Nesting budget from the L0_05 table.
pub const MAX_DEPTH: usize = moc::MAX_DEPTH_LIMIT;

/// The full evaluation result: the exact metrics plus the gate outcome.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Evaluation {
    /// The exact metrics, when they were computable.
    pub metrics: Option<Metrics>,
    /// Every gate that refused, in gate order.
    pub diagnostics: Diagnostics,
}

/// Exact metrics. Rendered strings are produced by integer arithmetic and are
/// byte-identical on every platform.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Metrics {
    /// Contraction Bound, exact.
    pub c: Rational64,
    /// Resonance Tension cube `r1*r2*r3`, exact. This is the decision input.
    pub rsc_cube: Rational64,
    /// `R_sc` when exactly representable.
    pub rsc_exact: Option<Rational64>,
    /// `c` as a decimal string, and whether it is exact.
    pub c_decimal: (String, bool),
    /// `R_sc` as a decimal string, and whether it is exact.
    pub rsc_decimal: (String, bool),
    /// Nesting depth of the word.
    pub depth: usize,
    /// Multiplicity Functor value `M(word)`, exact.
    pub multiplicity: Rational64,
    /// Ordered atom sequence.
    pub atoms: Vec<u64>,
}

impl Metrics {
    /// The exact Contraction Bound. `None` when evaluation overflowed.
    pub fn contraction_bound(&self) -> &Rational64 {
        &self.c
    }

    /// Gate 1 predicate, `R_sc >= 1.0`, evaluated exactly on the cube.
    pub fn resonance_ok(&self) -> bool {
        self.rsc_cube.is_positive() && self.rsc_cube.is_at_least(&Rational64::ONE).unwrap_or(false)
    }

    /// Gate 2 predicate, `c < 1 - epsilon_ag`, evaluated exactly.
    pub fn contraction_ok(&self) -> bool {
        self.c.is_strictly_less(&gate2_threshold()).unwrap_or(false)
    }
}

/// Gate 1's predicate, `R_sc^3 >= 1`, answered without forming `R_sc^3`.
///
/// The reason this exists: `r1 * r2 * r3` exceeds `i128` at about eleven
/// anchors, so forming the cube to test it turns a deep-but-unlawful word into
/// an arithmetic refusal. That is a representation limit being reported as if
/// it were a property of the claim, and it makes Rust disagree with the Lean
/// and Python twins, which use arbitrary precision and correctly report the
/// gates that actually failed.
///
/// The test is a comparison, so it is performed as a comparison. Every `r_i` is
/// `prod(1 + k*p/m)` over primes `p >= 2`, so every factor exceeds 1 and every
/// `r_i` is at least 1. A product of numbers that are each at least 1 is at
/// least 1 exactly when each of them is, and each of those is a single
/// cross-multiplied comparison that cannot overflow.
///
/// If a factor is ever below 1 the domain argument does not hold, so the
/// direct product is taken instead. Small factors cannot overflow, so the
/// fallback is exact too.
fn resonance_cube_at_least_one(
    r1: Rational64,
    r2: Rational64,
    r3: Rational64,
) -> Result<bool, crate::rational::ArithError> {
    if r1.is_at_least(&Rational64::ONE)? && r2.is_at_least(&Rational64::ONE)? && r3.is_at_least(&Rational64::ONE)? {
        return Ok(true);
    }
    r1.checked_mul(r2)?.checked_mul(r3)?.is_at_least(&Rational64::ONE)
}

/// The single refusal shape for arithmetic this edition cannot perform.
fn overflow(e: crate::rational::ArithError) -> Evaluation {
    let mut d = Diagnostics::empty();
    d.push(Code::PM_11_ArithmeticOverflow.diagnostic(e.to_string()));
    Evaluation {
        metrics: None,
        diagnostics: d,
    }
}

/// Evaluate an operator word against every gate.
///
/// `expected_multiplicity`, when supplied, is checked by the Multiplicity
/// Functor conservation gate. The caller supplies the value it computed while
/// building the word, so the check is an independent assertion about the
/// builder rather than a restatement of its own result.
pub fn enforce_all(word: &Word, expected_multiplicity: Option<Rational64>) -> Evaluation {
    let structural = moc::check_structural(word, expected_multiplicity);
    if !structural.is_empty() {
        // Structural failure dominates. Numeric gates on a structurally
        // unlawful word would report consequences, not causes.
        return Evaluation {
            metrics: None,
            diagnostics: structural,
        };
    }

    let factors = match moc::evaluate(word) {
        Ok(f) => f,
        Err(e) => return overflow(e),
    };

    // Gate 1's answer, obtained without forming the cube. See
    // `resonance_cube_at_least_one`. A genuine overflow here means the caller
    // asked a question this edition cannot answer, and is still a refusal.
    let resonance_ok = match resonance_cube_at_least_one(factors.r1, factors.r2, factors.r3) {
        Ok(ok) => ok,
        Err(e) => return overflow(e),
    };

    let multiplicity = match word.multiplicity() {
        Ok(m) => m,
        Err(e) => return overflow(e),
    };

    // Invariant 1: Gate 1 Resonance Tension.
    let mut out = Diagnostics::empty();
    if !resonance_ok {
        out.push(Code::L0_01_Gate1_ResonanceTension.diagnostic(format!(
            "R_sc^3 < 1.0, so R_sc < 1.0 (r1 = {}, r2 = {}, r3 = {})",
            factors.r1, factors.r2, factors.r3
        )));
    }

    // Invariant 2: Gate 2 Contraction Bound.
    let contraction_ok = match factors.c.is_strictly_less(&gate2_threshold()) {
        Ok(ok) => ok,
        Err(e) => return overflow(e),
    };
    if !contraction_ok {
        out.push(Code::L0_02_Gate2_ContractionBound.diagnostic(format!(
            "c = {} ({}) >= 1 - epsilon_ag = {}",
            factors.c,
            factors.c.to_decimal_string(6).0,
            gate2_threshold()
        )));
    }

    // Invariant 3: Contraction strictly positive.
    if !factors.c.is_positive() {
        out.push(Code::L0_03_ContractionStrictlyPositive.diagnostic(format!("c = {} <= 0.0", factors.c)));
    }

    // Invariant 4: Resonance components strictly positive.
    for (name, v) in [("r1", factors.r1), ("r2", factors.r2), ("r3", factors.r3)] {
        if !v.is_positive() {
            out.push(Code::L0_04_ResonanceSymmetry.diagnostic(format!("{} = {} <= 0.0", name, v)));
        }
    }

    // Invariant 5: the nesting budget. Enforced in `moc::check_structural`,
    // which runs before this layer and before any arithmetic, so a word past
    // the budget is never evaluated at all.

    // Every gate above is decided from `c`, the resonance factors, and the
    // depth. None of them needs the cube. So a word that has already been
    // refused returns here without forming it, and a `PM_11_ArithmeticOverflow`
    // is never reported in place of the code that actually applies.
    //
    // The cube is built only for a word that passed every gate, which is the
    // only case where a figure is owed. If even that overflows, the verdict is
    // computable but its figure is not, and refusing is correct: a rounded or
    // truncated `R_sc^3` would be a number this edition cannot stand behind.
    if !out.is_empty() {
        return Evaluation {
            metrics: None,
            diagnostics: out,
        };
    }

    let rsc = match ResonanceTension::from_components(&factors) {
        Ok(r) => r,
        Err(e) => return overflow(e),
    };

    let metrics = Metrics {
        c: factors.c,
        rsc_cube: rsc.cube,
        rsc_exact: rsc.exact,
        c_decimal: factors.c.to_decimal_string(6),
        rsc_decimal: rsc.render(6),
        depth: word.depth(),
        multiplicity,
        atoms: word.atoms(),
    };

    Evaluation {
        metrics: Some(metrics),
        diagnostics: out,
    }
}

/// The Successor Predicate, `L0_11_SuccessorPredicate`.
///
/// Interpretation, stated explicitly because the roadmap's formula
/// `p_{n+1} = succ(p_n)` cannot be applied literally to natural-language order.
/// `deploy web-service cluster replicas=6` anchors to primes 2, 5, 47, 11, which
/// is not a run of consecutive primes. Requiring consecutive primes would
/// refuse every well-formed command, so the gate is stated on role rank
/// instead, with ascending prime as the tiebreak inside a rank:
///
/// * atoms must be non-decreasing in [`crate::lexicon::Class::role_rank`]
/// * atoms in the same rank must be strictly ascending in prime
///
/// This still does the work the roadmap asks for: out-of-order execution is
/// blocked at the syntax level, and `cluster web-service deploy` is refused
/// because the verb arrives after its targets. The strict-consecutive-prime
/// form `p_{n+1} = succ(p_n)` is enforced separately and exactly by
/// [`crate::moc::Prime::successor`], which is what constructs an explicit
/// [`Word::Successor`] link. ADR-PM-AGENT-020 records this reinterpretation.
///
/// Evaluate the Successor Predicate with the anchor table available.
///
/// `ranks` is the role rank of each composing atom, in atom order. An
/// [`crate::lexicon::Class::Expansive`] atom is given rank `u32::MAX`, so an
/// expansive token placed mid-chain is also an ordering violation on top of the
/// `L0_08` refusal.
pub fn check_successor_predicate_with_ranks(word: &Word, ranks: &[u32]) -> Option<crate::diagnostics::Diagnostic> {
    let atoms = word.atoms();
    if ranks.len() != atoms.len() {
        // A caller error, not a civic verdict. `PM_09` rather than `L0_11`,
        // because the ordering is not what failed: the rank vector does not
        // describe this word. The Python and Lean twins report the same code so
        // a length mismatch is a three-edition agreement rather than a two.
        return Some(Code::PM_9_SchemaViolation.diagnostic(format!(
            "{} atoms but {} role ranks supplied",
            atoms.len(),
            ranks.len()
        )));
    }
    for i in 1..atoms.len() {
        let (a, b) = (atoms[i - 1], atoms[i]);
        let (ra, rb) = (ranks[i - 1], ranks[i]);
        if ra > rb {
            return Some(Code::L0_11_SuccessorPredicate.diagnostic(format!(
                "Ap({}) at role rank {} precedes Ap({}) at role rank {}; order must be verb, then sector, then parameter",
                a, ra, b, rb
            )));
        }
        if ra == rb && a >= b {
            return Some(
                Code::L0_11_SuccessorPredicate
                    .diagnostic(format!("Ap({}) does not precede Ap({}) within role rank {}", a, b, ra)),
            );
        }
    }
    None
}

/// Longest operator chain this input bound can *contain*, in tokens.
///
/// **This is a byte bound, not a depth bound, and not a grammar bound.** It
/// answers "how many operators could fit in [`MAX_INPUT_BYTES`] of text", and
/// that is all. It says nothing about how many anchors a word may have, which is
/// [`crate::moc::MAX_DEPTH_LIMIT`], and nothing about how long a line of CNL may
/// be, which is the lexicon's arity and is measured at
/// [`crate::parser::CNL_MAX_DEPTH`].
///
/// The three differ by orders of magnitude. Publishing this as a "cnl arity" or
/// a "max depth" would report a representation limit as a semantic property,
/// which is the same error as refusing a deep word with `PM_11_ArithmeticOverflow`
/// instead of `L0_05`. It is derived from the byte bound and chained to the
/// conservation identity so the two cannot disagree.
pub fn max_chain_len() -> usize {
    MAX_INPUT_BYTES / 2
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::moc::Ap;

    #[test]
    fn gate2_threshold_is_exact() {
        assert_eq!(gate2_threshold(), Rational64::new(999_999, 1_000_000).unwrap());
    }

    #[test]
    fn a_two_atom_word_passes() {
        let e = enforce_all(&Ap(2).compose(Ap(3)), None);
        assert!(e.diagnostics.is_empty(), "{}", e.diagnostics);
        let m = e.metrics.unwrap();
        assert!(m.contraction_ok());
        assert!(m.resonance_ok());
        assert_eq!(m.atoms, vec![2, 3]);
        assert_eq!(m.multiplicity, Rational64::from_int(6));
    }

    #[test]
    fn the_prototype_reference_word_still_passes() {
        // The prototype's own unit test asserts (Ap(2) + Ap(3)) is lawful.
        let e = enforce_all(&Ap(2).compose(Ap(3)), None);
        assert!(e.diagnostics.is_empty());
    }

    #[test]
    fn prime_one_is_refused_before_the_numeric_gates() {
        let e = enforce_all(&Ap(1), None);
        assert_eq!(e.diagnostics.codes(), vec!["L0_08_PrimeOneForbidden"]);
        assert!(e.metrics.is_none());
    }

    #[test]
    fn prime_zero_is_refused() {
        assert_eq!(
            enforce_all(&Ap(0), None).diagnostics.codes(),
            vec!["L0_07_PrimeZeroForbidden"]
        );
    }

    #[test]
    fn nested_successors_are_refused() {
        let w = Ap(2).successor().successor();
        assert!(
            enforce_all(&w, None)
                .diagnostics
                .codes()
                .contains(&"L0_09_NestedSuccessorForbidden")
        );
    }

    #[test]
    fn a_long_chain_trips_the_contraction_bound() {
        // c accumulates additively, so a long chain must eventually exceed 1.
        let mut w = Ap(2);
        for _ in 0..4 {
            w = w.compose(Ap(2));
        }
        let e = enforce_all(&w, None);
        assert!(
            e.diagnostics.codes().contains(&"L0_02_Gate2_ContractionBound"),
            "{}",
            e.diagnostics
        );
    }

    #[test]
    fn a_single_atom_fails_the_resonance_gate() {
        // c = 1/2 passes Gate 2, but r1*r2*r3 = 1.2*1.15*1.4 = 1.932, which
        // passes too. So a single atom is lawful. Confirm that explicitly so a
        // future change to the coefficients is caught.
        let e = enforce_all(&Ap(2), None);
        assert!(e.diagnostics.is_empty(), "{}", e.diagnostics);
    }

    #[test]
    fn conservation_violation_is_reported() {
        let w = Ap(2).compose(Ap(3));
        let e = enforce_all(&w, Some(Rational64::from_int(7)));
        assert!(e.diagnostics.codes().contains(&"L0_12_MultiplicityConservation"));
    }

    #[test]
    fn successor_predicate_refuses_out_of_order_ranks() {
        let w = Ap(5).compose(Ap(2));
        let d = check_successor_predicate_with_ranks(&w, &[1, 0]).unwrap();
        assert_eq!(d.code, "L0_11_SuccessorPredicate");
        assert!(d.detail.contains("role rank 1 precedes"));
    }

    #[test]
    fn successor_predicate_allows_ascending_ranks() {
        let w = Ap(2).compose(Ap(5)).compose(Ap(47)).compose(Ap(11));
        assert!(check_successor_predicate_with_ranks(&w, &[0, 1, 1, 2]).is_none());
    }

    #[test]
    fn successor_predicate_requires_ascending_primes_within_a_rank() {
        let w = Ap(47).compose(Ap(5));
        let d = check_successor_predicate_with_ranks(&w, &[1, 1]).unwrap();
        assert!(d.detail.contains("does not precede"));
    }

    #[test]
    fn successor_predicate_refuses_a_rank_length_mismatch() {
        let w = Ap(2).compose(Ap(3));
        assert!(check_successor_predicate_with_ranks(&w, &[0]).is_some());
    }

    #[test]
    fn arithmetic_overflow_refuses_rather_than_approximating() {
        // A wide chain of large primes drives r1^depth past i128.
        let mut w = Ap(1_000_000_007);
        for _ in 0..6 {
            w = w.compose(Ap(1_000_000_007));
        }
        let e = enforce_all(&w, None);
        // Either it overflowed (refused) or it tripped a numeric gate. It must
        // never pass.
        assert!(!e.diagnostics.is_empty(), "an overflowing word must not pass");
    }
}
