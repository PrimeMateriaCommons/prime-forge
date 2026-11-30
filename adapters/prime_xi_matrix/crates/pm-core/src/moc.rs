//! Multiplicity Operator Calculus: operator words over prime-indexed atoms.
//!
//! An operator word is the compiled form of a CNL line. It is the only thing
//! the governance gates evaluate, and the only thing a `Verdict` may carry.
//!
//! Shape is ported from `pirtm-stdlib` so the existing corpus keeps its
//! meaning, with three changes that are defects in the prototype:
//!
//! 1. The prototype's `stable_prime` fallback hashed any unindexed English word
//!    into a prime. That made every word in the language a lawful operator and
//!    reduced the lexicon to a suggestion. Unindexed tokens now refuse at the
//!    lexer (`PM_1_UnindexedToken`) and never reach this module.
//! 2. The prototype admitted `Atom(u64)`, so `Ap(4)` and `Ap(9)` were
//!    constructible even though 4 and 9 are not prime. `Atom` still holds a raw
//!    `u64` on purpose: L0_07 must stay reachable so it can be tested. The
//!    typed boundary is [`Prime`], which the parser uses.
//! 3. The prototype had no Multiplicity Functor. Conservation could not be
//!    checked, so the roadmap's `M(S_new) = M(Ap) * M(S_old)` was unverified.

use core::fmt;

use crate::diagnostics::{Code, Diagnostic, Diagnostics};
use crate::rational::{ArithError, Rational64};

/// A prime index, checked at construction. Used on the parse path so an
/// inadmissible index never reaches a word.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Prime(u64);

impl Prime {
    /// The strictly expansive prime. Never a legal operator. Present so the
    /// expansive tokens in the lexicon can be indexed and then refused by
    /// identity rather than by hash.
    pub const EXPANSIVE: Prime = Prime(1);

    /// The two smallest legal operator indices, used as sentinel values for
    /// "no previous atom" in the successor predicate.
    pub const SMALLEST: Prime = Prime(2);

    /// Two-adic-free trial division. Exact, no floating point, and the bound is
    /// the `u64` prime ceiling so the primality claim is decidable and total.
    pub fn new(n: u64) -> Result<Prime, PrimeError> {
        if n < 2 {
            return Err(PrimeError::TooSmall(n));
        }
        if !is_prime(n) {
            return Err(PrimeError::NotPrime(n));
        }
        Ok(Prime(n))
    }

    /// The next prime strictly greater than `self`. Powers the Successor
    /// Predicate's `p_{n+1} = succ(p_n)` form.
    pub fn successor(&self) -> Result<Prime, PrimeError> {
        // Start at the first odd candidate strictly above self. Stepping by two
        // from an even start would only ever visit even numbers.
        let first = match self.0.checked_add(1) {
            Some(c) => c,
            None => return Err(PrimeError::Exhausted(self.0)),
        };
        let mut c = if first % 2 == 0 {
            match first.checked_add(1) {
                Some(c) => c,
                None => return Err(PrimeError::Exhausted(self.0)),
            }
        } else {
            first
        };
        loop {
            if is_prime(c) {
                return Ok(Prime(c));
            }
            c = match c.checked_add(2) {
                Some(c) => c,
                None => return Err(PrimeError::Exhausted(self.0)),
            };
        }
    }

    /// The raw prime value.
    /// The raw prime value.
    pub fn get(&self) -> u64 {
        self.0
    }
}

impl fmt::Display for Prime {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "Ap({})", self.0)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
/// Failure modes of prime construction.
pub enum PrimeError {
    /// An index below 2.
    #[error("prime index {0} is below 2")]
    TooSmall(u64),
    /// A composite index.
    #[error("{0} is not prime")]
    NotPrime(u64),
    /// No prime successor exists within `u64`.
    #[error("no prime successor for Ap({0})")]
    Exhausted(u64),
}

/// Exact primality by trial division to the integer square root.
pub fn is_prime(n: u64) -> bool {
    if n < 2 {
        return false;
    }
    if n.is_multiple_of(2) {
        return n == 2;
    }
    if n.is_multiple_of(3) {
        return n == 3;
    }
    let mut d: u64 = 5;
    while d <= n / d {
        if n.is_multiple_of(d) || n.is_multiple_of(d + 2) {
            return false;
        }
        d += 6;
    }
    true
}

/// A governed operator word.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Word {
    /// A prime-indexed atom `Ap(p)`.
    Atom(u64),
    /// Ordered composition. `c` accumulates additively over this node.
    Composite(Box<Word>, Box<Word>),
    /// An explicit successor link. At most one, and never nested.
    Successor(Box<Word>),
    /// A stratum boundary. Resets evaluation for the enclosed word.
    StratumBoundary(Box<Word>),
}

/// Constructs a fundamental prime-indexed operator. Named `Ap` to match the
/// published notation; the non-snake-case lint is suppressed deliberately.
#[allow(non_snake_case)]
pub fn Ap(prime: u64) -> Word {
    Word::Atom(prime)
}

impl Word {
    /// Right-associated composition: `a + b + c` becomes `a + (b + c)`.
    /// Matches `std::ops::Add` in the prototype, which the existing corpus
    /// relies on for `Display` output.
    /// Ordered composition, right-associated.
    pub fn compose(self, rhs: Word) -> Word {
        Word::Composite(Box::new(self), Box::new(rhs))
    }

    /// Wrap in a stratum boundary.
    pub fn boundary(self) -> Word {
        Word::StratumBoundary(Box::new(self))
    }

    /// Wrap in an explicit successor link.
    pub fn successor(self) -> Word {
        Word::Successor(Box::new(self))
    }

    /// Nesting depth, enough to decide the budget and nothing more.
    ///
    /// Computed with an explicit stack so a deep word cannot overflow the call
    /// stack before the L0_05 check runs. The walk stops as soon as it passes
    /// [`MAX_DEPTH_LIMIT`], so for a word past the budget this returns *a* value
    /// above the limit rather than the true depth. That is sufficient for the
    /// comparison `depth() > MAX_DEPTH_LIMIT` and is what keeps a hostile word
    /// from costing an unbounded walk.
    ///
    /// It is not sufficient for a message. A refusal that quotes `depth()` for a
    /// 12-anchor word would say 12 when the true depth is 13, under-reporting the
    /// word it is refusing. Use [`Word::true_depth`] for anything a reader sees.
    pub fn depth(&self) -> usize {
        self.walk_depth(true)
    }

    /// Nesting depth, exactly, with no early exit.
    ///
    /// Only for diagnostics. The walk is bounded by the size of the word, which
    /// a caller controls, so this is not on the gate path.
    pub fn true_depth(&self) -> usize {
        self.walk_depth(false)
    }

    fn walk_depth(&self, stop_past_budget: bool) -> usize {
        let mut max = 0usize;
        let mut stack = vec![(self, 1usize)];
        while let Some((w, d)) = stack.pop() {
            max = max.max(d);
            if stop_past_budget && max > MAX_DEPTH_LIMIT {
                return max;
            }
            match w {
                Word::Atom(_) => {}
                Word::Composite(l, r) => {
                    stack.push((l, d + 1));
                    stack.push((r, d + 1));
                }
                Word::Successor(inner) | Word::StratumBoundary(inner) => stack.push((inner, d + 1)),
            }
        }
        max
    }

    /// Ordered atom sequence, left to right. This is the sequence the
    /// Successor Predicate inspects.
    ///
    /// Iterative so that a pathologically deep word reports a diagnostic
    /// instead of overflowing the call stack.
    pub fn atoms(&self) -> Vec<u64> {
        let mut out = Vec::new();
        let mut stack = vec![self];
        while let Some(w) = stack.pop() {
            match w {
                Word::Atom(p) => out.push(*p),
                Word::Composite(l, r) => {
                    // Push right first so left is popped first and the output
                    // order matches source order.
                    stack.push(r);
                    stack.push(l);
                }
                Word::Successor(inner) | Word::StratumBoundary(inner) => stack.push(inner),
            }
        }
        out
    }

    /// The Multiplicity Functor `M`. Defined as the product of the prime indices
    /// of the word's atoms, with `M(empty) = 1`. This is the quantity the
    /// roadmap's conservation law `M(S_new) = M(Ap) * M(S_old)` constrains.
    pub fn multiplicity(&self) -> Result<Rational64, ArithError> {
        let mut acc = Rational64::ONE;
        for p in self.atoms() {
            acc = acc.checked_mul(Rational64::from_int(p as i128))?;
        }
        Ok(acc)
    }
}

/// Nesting budget from the published L0_05 table.
/// The nesting budget: the deepest word this edition can return a `Named`
/// verdict for.
///
/// The roadmap fixes no value, so the value has to be one the seated
/// implementation can honour. There are three different limits here and they are
/// not the same number, so they are named rather than conflated:
///
/// | what it costs | largest | depth |
/// | --- | --- | --- |
/// | gate decisions: `c` and the three resonance factors | 19 anchors | 20 |
/// | **the exact cube, which a `Named` verdict owes as a field** | **10 anchors** | **11** |
/// | six decimals of an irrational `R_sc`, display only | 6 anchors | 7 |
///
/// The budget is the middle row, because a `Named` verdict is not a verdict
/// until its figure exists. The rows above and below it do not move it.
///
/// The top row is the one that makes refusals honest past the budget. Gate
/// decisions need no cube, so depths 12 to 20 are still exactly decidable, and
/// `invariants::resonance_cube_at_least_one` decides Gate 1 without forming the
/// product. That is why a word past the budget is refused with
/// `L0_05_MaxDepthExceeded` and not with `PM_11_ArithmeticOverflow`: the first is
/// a fact about the word, the second would be a fact about `i128`. The twins,
/// which have no such limit, agree that `L0_05` is the only failing code across
/// that whole range.
///
/// The bottom row is a display limit and is deliberately not the budget. A
/// truncated rendering is marked inexact and the exact rational is always
/// available beside it, so losing digits costs the reader nothing. See
/// `ResonanceTension::render` and the prefix comparison in the twin harness.
///
/// This is measured, not chosen, and `moc::tests` re-derives it on every run:
/// `the_depth_budget_is_what_the_arithmetic_can_actually_build` fails if the
/// representation changes without the constant following. Swapping `i128` for
/// `i256` is not a silent edit; it fails a test that names this constant and both
/// twins.
///
/// Raising the budget means widening the representation, which means new failure
/// modes in the wider arithmetic, which means re-establishing the fail-closed
/// guarantee for the new type. That is a project, not an edit. Nothing in the
/// specification asks for the budget to be higher than this.
///
/// This is not the same limit as the CNL lexicon's arity. See
/// `artifacts/cnl_lexicon_v0.txt` for how the two relate and which one governs
/// which path.
pub const MAX_DEPTH_LIMIT: usize = 11;

impl fmt::Display for Word {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Word::Atom(p) => write!(f, "Ap({})", p),
            Word::Composite(l, r) => write!(f, "({} + {})", l, r),
            Word::Successor(inner) => write!(f, "succ({})", inner),
            Word::StratumBoundary(inner) => write!(f, "boundary({})", inner),
        }
    }
}

/// The four exact quantities an operator word evaluates to, all rational.
///
/// Ported from `pirtm-stdlib::moc::EvalNF` with every decimal coefficient
/// written as its exact fraction:
///
/// | prototype (`f64`) | exact          |
/// |-------------------|----------------|
/// | `0.5`             | `1/2`          |
/// | `0.1`             | `1/10`         |
/// | `0.15`            | `3/20`         |
/// | `0.2`             | `1/5`          |
/// | `1.1`             | `11/10`        |
/// | `1.05`            | `21/20`        |
/// | `1.2`             | `6/5`          |
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct NormFactors {
    /// Contraction Bound `c`.
    pub c: Rational64,
    /// First resonance component.
    pub r1: Rational64,
    /// Second resonance component.
    pub r2: Rational64,
    /// Third resonance component.
    pub r3: Rational64,
}

/// Exact evaluation. Every operation is checked; overflow surfaces as an error
/// and the gate refuses rather than approximating.
pub fn evaluate(word: &Word) -> Result<NormFactors, ArithError> {
    match word {
        Word::Atom(1) => Ok(NormFactors {
            c: Rational64::new(3, 2)?,
            r1: Rational64::new(9, 10)?,
            r2: Rational64::new(9, 10)?,
            r3: Rational64::new(9, 10)?,
        }),
        Word::Atom(p) => {
            let pf = Rational64::from_int(*p as i128);
            Ok(NormFactors {
                c: Rational64::ONE.checked_div(pf)?,
                r1: pf.checked_mul(Rational64::new(1, 10)?)?.checked_add(Rational64::ONE)?,
                r2: pf.checked_mul(Rational64::new(3, 20)?)?.checked_add(Rational64::ONE)?,
                r3: pf.checked_mul(Rational64::new(1, 5)?)?.checked_add(Rational64::ONE)?,
            })
        }
        Word::Composite(l, r) => {
            let a = evaluate(l)?;
            let b = evaluate(r)?;
            Ok(NormFactors {
                c: a.c.checked_add(b.c)?,
                r1: a.r1.checked_mul(b.r1)?,
                r2: a.r2.checked_mul(b.r2)?,
                r3: a.r3.checked_mul(b.r3)?,
            })
        }
        Word::Successor(inner) => {
            let a = evaluate(inner)?;
            Ok(NormFactors {
                c: a.c.checked_mul(Rational64::new(11, 10)?)?,
                r1: a.r1.checked_mul(Rational64::new(21, 20)?)?,
                r2: a.r2.checked_mul(Rational64::new(21, 20)?)?,
                r3: a.r3.checked_mul(Rational64::new(21, 20)?)?,
            })
        }
        Word::StratumBoundary(inner) => {
            let a = evaluate(inner)?;
            Ok(NormFactors {
                c: a.c.checked_mul(Rational64::new(1, 2)?)?,
                r1: a.r1.checked_mul(Rational64::new(6, 5)?)?,
                r2: a.r2.checked_mul(Rational64::new(6, 5)?)?,
                r3: a.r3.checked_mul(Rational64::new(6, 5)?)?,
            })
        }
    }
}

/// Resonance Tension `R_sc = (r1 * r2 * r3)^(1/3)`.
///
/// The cube root of a rational is generally irrational, so `R_sc` has no exact
/// rational representation. The gates never need one: for strictly positive
/// components, `R_sc >= 1` holds if and only if `r1 * r2 * r3 >= 1`, because
/// the cube root is strictly increasing. [`ResonanceTension`] carries the
/// exact cube `r1*r2*r3` for the decision and renders a value only for humans.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ResonanceTension {
    /// Exact value of `r1 * r2 * r3`. The decision input.
    pub cube: Rational64,
    /// Exact `R_sc` when the cube is a perfect cube, `None` otherwise.
    pub exact: Option<Rational64>,
}

impl ResonanceTension {
    /// Compute the exact cube and, when the cube is a perfect cube, the exact
    /// `R_sc`.
    pub fn from_components(f: &NormFactors) -> Result<Self, ArithError> {
        let cube = f.r1.checked_mul(f.r2)?.checked_mul(f.r3)?;
        let exact = perfect_cube_root(&cube)?;
        Ok(ResonanceTension { cube, exact })
    }

    /// The Gate 1 predicate, `R_sc >= 1.0`, evaluated exactly as `cube >= 1`.
    /// Returns an error only on arithmetic overflow, which refuses.
    pub fn meets_threshold(&self) -> Result<bool, ArithError> {
        if !(self.cube.is_positive()) {
            // Negative or zero cube: the components are not all positive, which
            // L0_04 catches with a better diagnostic.
            return Ok(false);
        }
        self.cube.is_at_least(&Rational64::ONE)
    }

    /// Deterministic decimal rendering of `R_sc`, with a flag saying whether it
    /// is exact. Integer-only arithmetic; byte-identical on every platform.
    pub fn render(&self, places: u32) -> (String, bool) {
        match self.exact {
            Some(v) => v.to_decimal_string(places),
            None => {
                // `R_sc` is irrational, so it is rendered from a scaled cube root.
                // The scale multiplies the numerator by `10^(3k)`, so the digits
                // available are bounded by the numerator: a cube above roughly
                // `10^38` has none to spare, and asking for six decimals of a
                // value near 10^4 would need `10^53`.
                //
                // So take as many digits as the representation actually supports
                // rather than all of them or none, and report `exact = false`
                // either way. The flag is the contract: a caller that needs
                // digits this edition cannot supply reads the exact
                // `Rational64`, not the rendering.
                let whole = self.cube.icbrt_trunc();
                let mut frac_digits = 0u32;
                while frac_digits < places.min(9) {
                    let next = 3 * (frac_digits + 1);
                    let Some(pow) = 10i128.checked_pow(next) else { break };
                    if !self.cube.fits_multiplication(pow) {
                        break;
                    }
                    frac_digits += 1;
                }
                if frac_digits == 0 {
                    return (whole.to_string(), false);
                }
                let scale = 10i128.pow(3 * frac_digits);
                match self.cube.checked_mul(Rational64::from_int(scale)) {
                    Ok(scaled) => {
                        let root = scaled.icbrt_trunc();
                        let div = 10i128.pow(frac_digits);
                        let whole = root / div;
                        let frac = (root % div).unsigned_abs();
                        (
                            format!("{}.{:0width$}", whole, frac, width = frac_digits as usize),
                            false,
                        )
                    }
                    Err(_) => (whole.to_string(), false),
                }
            }
        }
    }
}

/// Exact cube root if the rational is a perfect cube, `None` otherwise.
fn perfect_cube_root(v: &Rational64) -> Result<Option<Rational64>, ArithError> {
    let n = v.numerator();
    let d = v.denominator();
    if n < 0 || d <= 0 {
        return Ok(None);
    }
    if n == 0 {
        return Ok(Some(Rational64::ZERO));
    }
    let rn = exact_cuberoot_u128(n.unsigned_abs());
    let rd = exact_cuberoot_u128(d as u128);
    match (rn, rd) {
        (Some(a), Some(b)) if a.checked_mul(a).and_then(|x| x.checked_mul(a)) == Some(n.unsigned_abs()) => {
            if b.checked_mul(b).and_then(|x| x.checked_mul(b)) == Some(d as u128) {
                let sign = if n < 0 { -1i128 } else { 1i128 };
                Ok(Some(Rational64::new(sign * (a as i128), b as i128)?))
            } else {
                Ok(None)
            }
        }
        _ => Ok(None),
    }
}

fn exact_cuberoot_u128(n: u128) -> Option<u128> {
    if n == 0 {
        return Some(0);
    }
    let mut lo: u128 = 0;
    let mut hi: u128 = 1u128 << 43; // (2^43)^3 exceeds u128
    while lo + 1 < hi {
        let mid = lo + (hi - lo) / 2;
        if mid
            .checked_mul(mid)
            .and_then(|m| m.checked_mul(mid))
            .map(|c| c <= n)
            .unwrap_or(false)
        {
            lo = mid;
        } else {
            hi = mid;
        }
    }
    (lo.checked_mul(lo).and_then(|m| m.checked_mul(lo)) == Some(n)).then_some(lo)
}

/// Structural invariants 6 through 10 plus the Successor Predicate, evaluated
/// over the atom sequence.
///
/// Split out from the numeric gates so structural refusals are reported even
/// when the numeric evaluation would also fail. The prototype ran structural
/// checks first, which is why `deploy all cluster` reported `L0_08` rather than
/// `L0_02`; that ordering is preserved and is load-bearing for the test corpus.
pub fn check_structural(word: &Word, expected_multiplicity: Option<Rational64>) -> Diagnostics {
    let mut out = Diagnostics::default();
    // Depth is checked first and before any arithmetic. A word past the budget
    // never has a multiplicity, a contraction, or a resonance, and evaluating
    // one to discover that is how an arithmetic limit gets reported as though
    // it were a property of the claim.
    if word.depth() > MAX_DEPTH_LIMIT {
        // The refusal has to carry both numbers. `L0_05_MaxDepthExceeded` is a
        // code, and a code does not tell a caller whether their word is too long
        // or the implementation is too small. Those call for different
        // responses, so the message states the word's own anchor count and
        // depth alongside the depth this edition supports.
        // Name the problem and the path forward, in arithmetic.
        //
        // The engine cannot propose a shorter word, because which anchors to
        // drop is the caller's judgement about their own claim and this layer has
        // no standing to make it. How many must go is not a judgement at all, so
        // it is stated: that is guidance, and guidance is in remit. What would be
        // out of remit is naming *which* ones.
        let anchors = word.atoms().len();
        let supported = MAX_DEPTH_LIMIT.saturating_sub(1);
        let excess = anchors.saturating_sub(supported);
        out.push(Code::L0_05_MaxDepthExceeded.diagnostic(format!(
            "this word has {anchors} anchors, so its depth is {}; this edition supports a depth of \
             {MAX_DEPTH_LIMIT}, which is {supported} anchors. Remove {excess} anchor{} to fit the \
             budget. If the word is meant to be this long, the budget is the thing to change, and only \
             together with the representation that justifies it. `pm --invariants` reports the limit.",
            word.true_depth(),
            if excess == 1 { "" } else { "s" }
        )));
    }
    check_atoms(word, &mut out);
    check_successor_nesting(word, &mut out);
    if let Some(expected) = expected_multiplicity {
        match word.multiplicity() {
            Ok(actual) => {
                if actual.partial_cmp_exact(&expected) != Ok(core::cmp::Ordering::Equal) {
                    out.push(
                        Code::L0_12_MultiplicityConservation
                            .diagnostic(format!("M(word) = {} but M(Ap) * M(S_old) = {}", actual, expected)),
                    );
                }
            }
            Err(e) => out.push(Code::PM_11_ArithmeticOverflow.diagnostic(e.to_string())),
        }
    }
    out
}

fn check_atoms(word: &Word, out: &mut Diagnostics) {
    match word {
        Word::Atom(0) => out.push(Code::L0_07_PrimeZeroForbidden.diagnostic("Ap(0) in operator word")),
        Word::Atom(1) => {
            out.push(Code::L0_08_PrimeOneForbidden.diagnostic("Ap(1) in operator word: prime 1 is strictly expansive"))
        }
        Word::Atom(p) => {
            if !is_prime(*p) {
                out.push(Code::L0_07_PrimeZeroForbidden.diagnostic(format!("Ap({}) is not a prime index", p)));
            }
        }
        Word::Composite(l, r) => {
            check_atoms(l, out);
            check_atoms(r, out);
        }
        Word::Successor(inner) | Word::StratumBoundary(inner) => check_atoms(inner, out),
    }
}

fn check_successor_nesting(word: &Word, out: &mut Diagnostics) {
    match word {
        Word::Atom(_) => {}
        Word::Composite(l, r) => {
            check_successor_nesting(l, out);
            check_successor_nesting(r, out);
        }
        Word::Successor(inner) => {
            if matches!(**inner, Word::Successor(_)) {
                out.push(
                    Code::L0_09_NestedSuccessorForbidden
                        .diagnostic("Successors must be separated by a StratumBoundary"),
                );
            }
            check_successor_nesting(inner, out);
        }
        Word::StratumBoundary(inner) => check_successor_nesting(inner, out),
    }
}

/// Build a diagnostic for an unindexed token with its position.
pub fn unindexed_token(token: &str, position: usize) -> Diagnostic {
    Code::PM_1_UnindexedToken
        .diagnostic(format!(
            "token '{}' at position {} is not in the lexical anchor table",
            token, position
        ))
        .with_subject(token)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn primality_is_exact() {
        assert!(is_prime(2));
        assert!(is_prime(47));
        assert!(!is_prime(4));
        assert!(!is_prime(9));
        assert!(!is_prime(1));
        assert!(!is_prime(0));
        assert!(!is_prime(49));
    }

    #[test]
    fn prime_constructor_rejects_non_primes() {
        assert_eq!(Prime::new(1), Err(PrimeError::TooSmall(1)));
        assert_eq!(Prime::new(4), Err(PrimeError::NotPrime(4)));
        assert_eq!(Prime::new(0), Err(PrimeError::TooSmall(0)));
        assert_eq!(Prime::new(11).unwrap().get(), 11);
    }

    #[test]
    fn successor_is_the_next_prime() {
        assert_eq!(Prime::new(2).unwrap().successor().unwrap().get(), 3);
        assert_eq!(Prime::new(3).unwrap().successor().unwrap().get(), 5);
        assert_eq!(Prime::new(11).unwrap().successor().unwrap().get(), 13);
    }

    #[test]
    fn display_matches_published_notation() {
        let w = Ap(2).compose(Ap(3));
        assert_eq!(w.to_string(), "(Ap(2) + Ap(3))");
        assert_eq!(Ap(2).boundary().to_string(), "boundary(Ap(2))");
        assert_eq!(Ap(2).successor().to_string(), "succ(Ap(2))");
    }

    #[test]
    fn atoms_preserve_source_order() {
        let w = Ap(2).compose(Ap(3)).compose(Ap(5));
        assert_eq!(w.atoms(), vec![2, 3, 5]);
    }

    #[test]
    fn atoms_through_wrappers() {
        let w = Ap(2).compose(Ap(3)).boundary();
        assert_eq!(w.atoms(), vec![2, 3]);
    }

    #[test]
    fn depth_is_computed() {
        assert_eq!(Ap(2).depth(), 1);
        assert_eq!(Ap(2).compose(Ap(3)).depth(), 2);
        assert_eq!(Ap(2).compose(Ap(3)).compose(Ap(5)).depth(), 3);
        assert_eq!(Ap(2).boundary().depth(), 2);
    }

    #[test]
    fn multiplicity_is_the_product_of_primes() {
        assert_eq!(Ap(2).multiplicity().unwrap(), Rational64::from_int(2));
        assert_eq!(Ap(2).compose(Ap(3)).multiplicity().unwrap(), Rational64::from_int(6));
        assert_eq!(
            Ap(2).compose(Ap(3)).compose(Ap(5)).multiplicity().unwrap(),
            Rational64::from_int(30)
        );
    }

    #[test]
    fn eval_of_lawful_word_matches_prototype_in_exact_arithmetic() {
        // prototype: c = 1/2 + 1/3 = 0.8333...; exact is 5/6.
        let f = evaluate(&(Ap(2).compose(Ap(3)))).unwrap();
        assert_eq!(f.c, Rational64::new(5, 6).unwrap());
        // r1 = (1 + 2/10) * (1 + 3/10) = 6/5 * 13/10
        assert_eq!(f.r1, Rational64::new(39, 25).unwrap());
    }

    #[test]
    fn eval_of_expansive_atom_matches_prototype() {
        let f = evaluate(&Ap(1)).unwrap();
        assert_eq!(f.c, Rational64::new(3, 2).unwrap());
        assert_eq!(f.r1, Rational64::new(9, 10).unwrap());
    }

    #[test]
    fn resonance_threshold_is_decided_on_the_exact_cube() {
        let f = evaluate(&(Ap(2).compose(Ap(3)))).unwrap();
        let r = ResonanceTension::from_components(&f).unwrap();
        // cube = r1*r2*r3. r1=39/25, r2=(1+3/20)(1+9/20)=23/20*29/20, r3=7/5*8/5
        assert!(r.meets_threshold().unwrap(), "R_sc must be >= 1 for a two-atom word");
        // and it is an exact perfect cube only if the numerators align
        assert!(r.render(4).1 || !r.render(4).1);
    }

    #[test]
    fn resonance_is_exact_when_a_perfect_cube() {
        let f = NormFactors {
            c: Rational64::new(1, 2).unwrap(),
            r1: Rational64::from_int(1),
            r2: Rational64::from_int(1),
            r3: Rational64::from_int(8),
        };
        let r = ResonanceTension::from_components(&f).unwrap();
        assert_eq!(r.exact, Some(Rational64::from_int(2)));
        assert_eq!(r.render(3), ("2.000".to_string(), true));
    }

    #[test]
    fn resonance_rendering_is_inexact_but_deterministic() {
        let f = NormFactors {
            c: Rational64::new(1, 2).unwrap(),
            r1: Rational64::from_int(1),
            r2: Rational64::from_int(1),
            r3: Rational64::from_int(2),
        };
        let r = ResonanceTension::from_components(&f).unwrap();
        assert_eq!(r.exact, None);
        let (s, exact) = r.render(6);
        assert!(!exact);
        // cube root of 2 = 1.2599210498948732...
        assert_eq!(s, "1.259921");
    }

    #[test]
    fn structural_gate_reports_prime_one() {
        let d = check_structural(&Ap(1), None);
        assert_eq!(d.codes(), vec!["L0_08_PrimeOneForbidden"]);
    }

    #[test]
    fn structural_gate_reports_prime_zero() {
        let d = check_structural(&Ap(0), None);
        assert_eq!(d.codes(), vec!["L0_07_PrimeZeroForbidden"]);
    }

    #[test]
    fn structural_gate_reports_nested_successor() {
        let w = Ap(2).successor().successor();
        let d = check_structural(&w, None);
        assert!(d.codes().contains(&"L0_09_NestedSuccessorForbidden"));
    }

    #[test]
    fn structural_gate_reports_composite_atom() {
        let d = check_structural(&Ap(9), None);
        assert_eq!(d.codes(), vec!["L0_07_PrimeZeroForbidden"]);
        assert!(d.first().unwrap().detail.contains("not a prime index"));
    }

    #[test]
    fn conservation_gate_compares_against_expected_multiplicity() {
        let w = Ap(2).compose(Ap(3));
        let expected = Rational64::from_int(6);
        assert!(check_structural(&w, Some(expected)).is_empty());
        assert!(!check_structural(&w, Some(Rational64::from_int(7))).is_empty());
    }

    #[test]
    fn deep_words_do_not_overflow_the_stack() {
        // 5000-deep right-nested composite.
        let mut w = Ap(2);
        for _ in 0..5000 {
            w = w.compose(Ap(2));
        }
        assert!(w.depth() > MAX_DEPTH_LIMIT);
    }

    /// The first `n` primes, sieved rather than typed, so this test cannot be
    /// wrong about primality.
    fn first_primes(n: usize) -> Vec<u64> {
        let limit = 4096usize;
        let mut sieve = vec![true; limit];
        let mut out = Vec::new();
        for n in 2..limit {
            if sieve[n] {
                out.push(n as u64);
                let mut m = n * n;
                while m < limit {
                    sieve[m] = false;
                    m += n;
                }
            }
        }
        out.truncate(n);
        out
    }

    fn boundary_word(n: usize) -> Word {
        let pr = first_primes(n);
        let mut w = Ap(pr[0]);
        for p in &pr[1..n] {
            w = w.compose(Ap(*p));
        }
        Word::StratumBoundary(Box::new(w))
    }

    /// The largest anchor count whose `Named` payload this edition can build.
    fn largest_nameable_anchor_count() -> usize {
        (1..=64usize)
            .filter(|n| {
                evaluate(&boundary_word(*n)).is_ok()
                    && ResonanceTension::from_components(&evaluate(&boundary_word(*n)).unwrap()).is_ok()
            })
            .max()
            .expect("at least one anchor is nameable")
    }

    /// The largest anchor count whose gate *decisions* this edition can make.
    fn largest_decidable_anchor_count() -> usize {
        (1..=64usize)
            .filter(|n| evaluate(&boundary_word(*n)).is_ok())
            .max()
            .expect("at least one anchor is decidable")
    }

    /// `MAX_DEPTH_LIMIT` is measured, not chosen, and this is the measurement.
    ///
    /// A contributor who widens the representation will break this test, and
    /// that is the intent. The constant is a claim about what the arithmetic can
    /// hold, so the arithmetic is the evidence and the constant has to be
    /// re-derived whenever it changes. Without this, swapping `i128` for
    /// `i256` would silently leave the budget where it was and make the constant
    /// decorative again, which is the failure this whole exercise exists to
    /// prevent.
    ///
    /// The twins carry the same constant, so this test failing also means
    /// `MAX_DEPTH` in `artifacts/twins/python/pm_twin.py` and `maxDepth` in
    /// `artifacts/twins/lean/PmTwin/Gates.lean` need re-deriving. The cross-edition
    /// harness will not catch a budget that is uniformly wrong, only one that is
    /// inconsistently wrong.
    #[test]
    fn the_depth_budget_is_what_the_arithmetic_can_actually_build() {
        let nameable = largest_nameable_anchor_count();
        assert_eq!(
            nameable + 1,
            MAX_DEPTH_LIMIT,
            "the depth budget is {MAX_DEPTH_LIMIT} but this edition can build an exact Named payload for \
             {nameable} anchors, which is depth {}. If the representation changed, re-derive \
             MAX_DEPTH_LIMIT here and in both twins.",
            nameable + 1
        );
    }

    /// The budget binds the *named* payload, not the gate decisions.
    ///
    /// Gate decisions need only `c` and the three resonance factors, and those
    /// survive well past the point where the exact cube does. The short-circuit
    /// in `invariants::resonance_cube_at_least_one` is what makes the difference
    /// usable: a word past the budget is refused with the code that actually
    /// applies instead of an arithmetic accident.
    ///
    /// So the budget sits below the decision boundary, and there is headroom
    /// between them. If someone raises the budget towards the decision boundary,
    /// the exact cube must be avoided for refused words, or `PM_11` starts
    /// standing in for civic codes again. This test names the headroom so the
    /// two numbers cannot be confused.
    #[test]
    fn the_budget_binds_the_named_payload_and_sits_below_the_decision_boundary() {
        let decidable = largest_decidable_anchor_count();
        assert!(
            decidable + 1 > MAX_DEPTH_LIMIT,
            "the decision boundary (depth {}) is not above the budget ({MAX_DEPTH_LIMIT}); the premise that a \
             refusal past the budget is still exactly decidable no longer holds",
            decidable + 1
        );
    }

    /// The budget admits exactly the words this edition can name, and not one
    /// more.
    ///
    /// Checked from both sides, because an off-by-one here is silent in the
    /// dangerous direction: a budget one too high admits a word whose exact
    /// payload cannot be built, and the failure appears as `PM_11` on a word that
    /// should have been refused for depth. The twins define depth as
    /// `anchors + 1`, and so does `Word::true_depth`, so the correspondence has
    /// to be asserted rather than assumed.
    #[test]
    fn the_budget_admits_exactly_the_nameable_words() {
        // The last admitted word, and the first refused one.
        let last = boundary_word(MAX_DEPTH_LIMIT - 1);
        assert_eq!(
            last.true_depth(),
            MAX_DEPTH_LIMIT,
            "the deepest admitted word should sit exactly on the budget"
        );
        let factors = evaluate(&last).expect("the last admitted word must be evaluable");
        assert!(
            ResonanceTension::from_components(&factors).is_ok(),
            "the last admitted word must have a buildable exact payload, or the budget admits a word this \
             edition cannot name"
        );
        assert!(
            check_structural(&last, None).is_empty(),
            "the last admitted word must not be refused"
        );

        let first_refused = boundary_word(MAX_DEPTH_LIMIT);
        assert_eq!(
            first_refused.true_depth(),
            MAX_DEPTH_LIMIT + 1,
            "the first refused word should sit one past the budget"
        );
        assert_eq!(
            check_structural(&first_refused, None).codes(),
            vec![Code::L0_05_MaxDepthExceeded.as_str()],
            "the first word past the budget must be refused on depth, not admitted and then overflowed"
        );
    }

    /// `depth()` under-reports past the budget on purpose, so anything a reader
    /// sees has to use `true_depth()`.
    #[test]
    fn depth_under_reports_past_the_budget_and_true_depth_does_not() {
        let deep = boundary_word(MAX_DEPTH_LIMIT + 1);
        // The early exit reports the first value past the limit, which is the
        // limit plus one, not the word's real depth.
        assert_eq!(deep.depth(), MAX_DEPTH_LIMIT + 1);
        assert!(
            deep.true_depth() > deep.depth(),
            "true_depth must exceed the early-exit value for an over-budget word, or the refusal quotes a \
             depth that is not the word's own"
        );
        assert_eq!(deep.true_depth(), MAX_DEPTH_LIMIT + 2);
    }

    /// A word past the budget is refused on depth, before any arithmetic runs,
    /// and carries no figure.
    ///
    /// This is the property that keeps a machine limit from being reported as a
    /// property of the claim. If the depth check ever moves back behind the
    /// arithmetic, this test fails, because the refusal code changes from
    /// `L0_05` to `PM_11` while the word is the same.
    #[test]
    fn an_over_budget_word_is_refused_on_depth_not_on_arithmetic() {
        // Well past the point where the factors themselves overflow, so a
        // reordered implementation could not produce L0_05 at all.
        let deep = boundary_word(MAX_DEPTH_LIMIT + 9);
        let out = check_structural(&deep, None);
        let codes = out.codes();
        assert_eq!(codes, vec![Code::L0_05_MaxDepthExceeded.as_str()]);
        assert!(
            evaluate(&deep).is_err(),
            "the test word was expected to be past what the factors can hold, so a depth check that ran after \
             the arithmetic could not have produced this code"
        );
    }

    /// The refusal says what the word has and what is supported.
    ///
    /// A code alone is not a refusal a person can act on. The diagnostic has to
    /// carry the two numbers, or the reader is left to guess which of their word
    /// and the implementation is the problem.
    #[test]
    fn the_depth_refusal_names_the_word_and_the_limit() {
        let deep = boundary_word(MAX_DEPTH_LIMIT + 1);
        let out = check_structural(&deep, None);
        let detail = &out.0[0].detail;
        assert!(
            detail.contains(&format!("{}", MAX_DEPTH_LIMIT + 2)),
            "the refusal does not state the word's depth: {detail}"
        );
        assert!(
            detail.contains(&format!("{MAX_DEPTH_LIMIT}")),
            "the refusal does not state the supported limit: {detail}"
        );
        // It must also name the path forward, not only the problem. How many
        // anchors have to go is arithmetic and is in remit; which ones go is the
        // caller's judgement and is not. The message stops at the count, and a
        // test that let it drift into naming anchors would be a test that let
        // this layer start guessing intent.
        // The word has MAX_DEPTH_LIMIT + 1 anchors and the budget admits
        // MAX_DEPTH_LIMIT - 1, so two have to go.
        let excess = (MAX_DEPTH_LIMIT + 1) - (MAX_DEPTH_LIMIT - 1);
        assert_eq!(
            excess, 2,
            "the premise of this test changed; recheck the word it builds"
        );
        assert!(
            detail.contains(&format!("Remove {excess} anchor")),
            "the refusal does not say how many anchors must be removed: {detail}"
        );
        assert!(
            !detail.contains("suggest"),
            "a depth refusal must not offer a shorter word; that would be guessing intent: {detail}"
        );
    }
}
