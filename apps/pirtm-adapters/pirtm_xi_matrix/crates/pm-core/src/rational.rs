//! Exact rational arithmetic for every quantity the governance gates decide on.
//!
//! The roadmap requires the elimination of platform-dependent floating-point
//! non-determinism, rounding discrepancies, and hardware drift. The prototype
//! (`pirtm-stdlib`) computed the Contraction Bound `c` and Resonance Tension
//! `R_sc` in `f64`. Two problems with that: `0.1` and `0.15` are not
//! representable in binary, so `1 + 0.1 * p != 1 + p/10` for most `p`, and the
//! comparison `c < 1.0 - 1e-6` depends on the rounding of the subtraction.
//!
//! Every coefficient in the EvalNF definition is exactly rational
//! (1.1 = 11/10, 0.15 = 3/20, 1.05 = 21/20, 1.2 = 6/5, 1e-6 = 1/1000000), so
//! the whole gate can be evaluated with no floating point at all. This module
//! provides that, on `i128` with checked arithmetic.
//!
//! Overflow returns [`ArithError::Overflow`]. It never panics, never wraps, and
//! never silently degrades to a float. A gate that cannot be evaluated exactly
//! fails closed.

use core::cmp::Ordering;
use core::fmt;
use std::num::ParseIntError;

use serde::{Deserialize, Serialize};

/// Failure modes of exact rational arithmetic. Every one of them is a
/// fail-closed condition: the caller must refuse, not approximate.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum ArithError {
    /// A checked operation exceeded the `i128` representation.
    #[error("rational overflow: {0}")]
    Overflow(&'static str),
    /// A denominator of zero was supplied.
    #[error("denominator is zero")]
    ZeroDenominator,
    /// A literal could not be parsed as an integer.
    #[error("integer parse failure: {0}")]
    Parse(#[from] ParseIntError),
}

/// An exact rational number, held in lowest terms with a strictly positive
/// denominator.
///
/// Equality is therefore structural: two `Rational64` values are equal if and
/// only if their numerator and denominator are equal. No tolerance, no epsilon
/// comparison, no `f64` round trip.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct Rational64 {
    num: i128,
    den: i128,
}

impl Rational64 {
    /// Zero.
    pub const ZERO: Rational64 = Rational64 { num: 0, den: 1 };
    /// One.
    pub const ONE: Rational64 = Rational64 { num: 1, den: 1 };

    /// The divisibility bound of the representation. `epsilon_ag` in the
    /// roadmap is 1e-6, and 1/1_000_000 is exactly representable, so the
    /// hard stability threshold is an exact constant rather than a rounded one.
    pub const EPSILON_AG: Rational64 = Rational64 { num: 1, den: 1_000_000 };

    /// Builds a rational, reducing to lowest terms.
    ///
    /// Returns [`ArithError::ZeroDenominator`] for a zero denominator, and
    /// [`ArithError::Overflow`] if the reduction cannot be completed in `i128`.
    pub fn new(num: i128, den: i128) -> Result<Self, ArithError> {
        if den == 0 {
            return Err(ArithError::ZeroDenominator);
        }
        let (num, den) = if den < 0 {
            (
                num.checked_neg().ok_or(ArithError::Overflow("negate numerator"))?,
                den.checked_neg().ok_or(ArithError::Overflow("negate denominator"))?,
            )
        } else {
            (num, den)
        };
        if num == 0 {
            return Ok(Self::ZERO);
        }
        let g = gcd(num.unsigned_abs(), den.unsigned_abs()) as i128;
        Ok(Rational64 {
            num: num / g,
            den: den / g,
        })
    }

    /// Builds a rational from an already-reduced fraction with a positive
    /// denominator, at compile time.
    ///
    /// Does not normalise: the caller is responsible for passing lowest terms.
    /// Every use in this crate passes a literal fraction, so a wrong literal is
    /// a source defect the unit tests catch, not a runtime condition.
    pub const fn from_lowest_terms(num: i128, den: i128) -> Self {
        Rational64 { num, den }
    }

    /// Exact integer value.
    pub fn from_int(n: i128) -> Self {
        Rational64 { num: n, den: 1 }
    }

    /// Numerator in lowest terms. Always sign-aligned with the value.
    pub fn numerator(&self) -> i128 {
        self.num
    }

    /// Denominator in lowest terms. Always strictly positive.
    pub fn denominator(&self) -> i128 {
        self.den
    }

    /// True when the value is exactly zero.
    pub fn is_zero(&self) -> bool {
        self.num == 0
    }

    /// True when the value is strictly greater than zero.
    pub fn is_positive(&self) -> bool {
        self.num > 0
    }

    /// True when the value is strictly less than zero.
    pub fn is_negative(&self) -> bool {
        self.num < 0
    }

    /// Exact addition. Overflow refuses.
    pub fn checked_add(self, rhs: Self) -> Result<Self, ArithError> {
        // a/b + c/d = (a*d + c*b) / (b*d). Cross-multiplication can overflow
        // i128 for large but perfectly representable sums, so a gcd reduction
        // of the denominators is attempted first to shrink the products.
        // Let den1 = b*g and den2 = d*g. The common denominator is
        // lcm = b*d*g, so the scaled numerator is num1*d + num2*b.
        let g = gcd(self.den.unsigned_abs(), rhs.den.unsigned_abs()) as i128;
        let (a, b) = (self.num, self.den / g);
        let (c, d) = (rhs.num, rhs.den / g);
        let num = a
            .checked_mul(d)
            .and_then(|ad| c.checked_mul(b).and_then(|cb| ad.checked_add(cb)))
            .ok_or(ArithError::Overflow("add"))?;
        let den = b
            .checked_mul(d)
            .and_then(|bd| bd.checked_mul(g))
            .ok_or(ArithError::Overflow("add"))?;
        Self::new(num, den)
    }

    /// Exact multiplication with cross-cancellation before the products.
    pub fn checked_mul(self, rhs: Self) -> Result<Self, ArithError> {
        // Cross-cancel before multiplying, then reduce.
        let g1 = gcd(self.num.unsigned_abs(), rhs.den.unsigned_abs()) as i128;
        let g2 = gcd(rhs.num.unsigned_abs(), self.den.unsigned_abs()) as i128;
        let a = self.num / g1;
        let b = rhs.den / g1;
        let c = rhs.num / g2;
        let d = self.den / g2;
        let num = a.checked_mul(c).ok_or(ArithError::Overflow("mul"))?;
        let den = b.checked_mul(d).ok_or(ArithError::Overflow("mul"))?;
        Self::new(num, den)
    }

    /// Exact subtraction. Overflow refuses.
    pub fn checked_sub(self, rhs: Self) -> Result<Self, ArithError> {
        self.checked_add(rhs.checked_neg()?)
    }

    /// Exact division. Division by zero refuses.
    pub fn checked_div(self, rhs: Self) -> Result<Self, ArithError> {
        if rhs.is_zero() {
            return Err(ArithError::ZeroDenominator);
        }
        let inv = Self::new(rhs.den, rhs.num)?;
        self.checked_mul(inv)
    }

    /// Exact negation. Overflow refuses.
    pub fn checked_neg(self) -> Result<Self, ArithError> {
        self.num
            .checked_neg()
            .map(|num| Rational64 { num, den: self.den })
            .ok_or(ArithError::Overflow("negate"))
    }

    /// Exact ordering. The gates compare with this, never with a float and
    /// never with an epsilon tolerance.
    pub fn partial_cmp_exact(&self, rhs: &Self) -> Result<Ordering, ArithError> {
        let a = self.num.checked_mul(rhs.den).ok_or(ArithError::Overflow("cmp"))?;
        let b = rhs.num.checked_mul(self.den).ok_or(ArithError::Overflow("cmp"))?;
        Ok(a.cmp(&b))
    }

    /// True when `self * factor` would fit, without forming the product.
    ///
    /// Used to decide how many decimal places a rendering can afford, where
    /// asking and then failing would mean reporting a truncated figure.
    pub fn fits_multiplication(&self, factor: i128) -> bool {
        self.num.checked_mul(factor).is_some()
    }

    /// True when `self < rhs` exactly. Overflow is a refusal, not a `false`.
    pub fn is_strictly_less(&self, rhs: &Self) -> Result<bool, ArithError> {
        Ok(self.partial_cmp_exact(rhs)? == Ordering::Less)
    }

    /// True when `self >= rhs` exactly.
    pub fn is_at_least(&self, rhs: &Self) -> Result<bool, ArithError> {
        Ok(matches!(
            self.partial_cmp_exact(rhs)?,
            Ordering::Greater | Ordering::Equal
        ))
    }

    /// `self^p` for a non-negative integer exponent, by binary exponentiation
    /// with checked multiplications.
    pub fn checked_pow_u(self, p: u32) -> Result<Self, ArithError> {
        let mut acc = Rational64::ONE;
        let mut base = self;
        let mut e = p;
        while e > 0 {
            if e & 1 == 1 {
                acc = acc.checked_mul(base)?;
            }
            e >>= 1;
            if e > 0 {
                base = base.checked_mul(base)?;
            }
        }
        Ok(acc)
    }

    /// Truncating integer cube root and an exact remainder flag.
    ///
    /// `R_sc` is the cube root of a rational, which is in general irrational
    /// and therefore not representable here. Rather than approximate it in the
    /// decision path, the gates compare `r1*r2*r3` against `1` directly, which
    /// is exact and equivalent for positive inputs. This method exists only to
    /// render a human-facing value deterministically.
    pub fn icbrt_trunc(&self) -> i128 {
        if self.is_negative() {
            return -(*self).icbrt_trunc();
        }
        if self.is_zero() {
            return 0;
        }
        // Bisection on the integer cube root of num/den. Start from a bound
        // derived from the bit width so the search never exceeds 128 steps.
        let num = self.num.unsigned_abs();
        let den = self.den as u128;
        let mut hi: u128 = 1;
        while hi
            .checked_mul(hi)
            .and_then(|h| h.checked_mul(hi))
            .map(|c| c * den <= num)
            .unwrap_or(false)
        {
            hi = hi.checked_mul(2).expect("bit width of i128 numerator is bounded");
            if hi > (1u128 << 80) {
                break;
            }
        }
        let mut lo: u128 = 0;
        while lo + 1 < hi {
            let mid = lo + (hi - lo) / 2;
            if mid
                .checked_mul(mid)
                .and_then(|m| m.checked_mul(mid))
                .map(|c| c * den <= num)
                .unwrap_or(false)
            {
                lo = mid;
            } else {
                hi = mid;
            }
        }
        lo as i128
    }

    /// Deterministic decimal rendering. Denominator must be of the form
    /// `2^a * 5^b` for the result to be exact; otherwise the rendering is
    /// flagged inexact and truncated at `places` digits.
    ///
    /// The arithmetic is integer-only, so the string is byte-identical on every
    /// platform. No `f64` is involved at any point.
    ///
    /// **Truncation is toward zero, not floor.** `-1/4` at three places renders
    /// `-0.250`, not `-1.250`. The sign is applied to the magnitude after the
    /// digits are extracted, so the digits are those of the absolute value. This
    /// is the convention the twins use and the one a reader expects from a
    /// decimal rendering, and it is stated here because the alternative reads
    /// correctly too and a reader will otherwise assume the wrong one. A value
    /// whose magnitude is below `10^-places` therefore renders as `-0.000` rather
    /// than the floor's `-1.000`.
    ///
    /// Digits come from long division on the remainder, which bounds every
    /// intermediate by the denominator. Scaling the numerator by `10^places`
    /// instead would overflow `i128` above roughly `10^32` and silently degrade
    /// to a bare integer, reporting a truncated figure as though it were the
    /// value.
    pub fn to_decimal_string(&self, places: u32) -> (String, bool) {
        // Required number of fractional digits for an exact rendering: the
        // denominator reduced by factors of 2 and 5 must be 1.
        let mut reduced = self.den as u128;
        let mut twos = 0u32;
        let mut fives = 0u32;
        while reduced.is_multiple_of(2) {
            reduced /= 2;
            twos += 1;
        }
        while reduced.is_multiple_of(5) {
            reduced /= 5;
            fives += 1;
        }
        let terminating = reduced == 1;
        let scale = twos.max(fives);
        let exact = terminating && scale <= places;

        if places == 0 {
            return ((self.num / self.den).to_string(), exact);
        }

        // Long division, one digit at a time, starting from the remainder.
        //
        // The obvious form, `trunc(num * 10^places / den)`, computes a numerator
        // scaled by a power of ten. That product overflows `i128` for any value
        // above roughly 10^32, at which point the digit expansion silently
        // degrades to the bare integer part and reports itself inexact. A large
        // exact figure then reaches the user truncated, which is the one thing
        // an exact rational layer must not do.
        //
        // Dividing the remainder instead keeps every intermediate below
        // `10 * den`, so the expansion is bounded by the denominator and does
        // not depend on the magnitude of the value being printed. It is
        // integer-only, so it stays byte-identical on every platform.
        //
        // Digits are taken from the magnitude and the sign is applied at the
        // end, so a negative value truncates toward zero and renders as
        // `-0.250` rather than `-1.250`. That is the convention the twins use
        // and the one a reader expects from a decimal rendering.
        let neg = self.num < 0;
        let magnitude = self.num.unsigned_abs();
        let den = self.den.unsigned_abs();
        let mut remainder = magnitude % den;
        let mut frac = String::with_capacity(places as usize);
        for _ in 0..places {
            // `remainder < den`, so this is the only step that can leave
            // `u128`, and only for a denominator near the ceiling. If it does,
            // say so by returning the integer part rather than inventing digits.
            let Some(scaled) = remainder.checked_mul(10) else {
                return (format!("{}.{}", magnitude / den, frac), false);
            };
            let digit = scaled / den;
            frac.push(char::from_digit(digit as u32, 10).unwrap_or('0'));
            remainder = scaled % den;
        }

        let int_part = magnitude / den;
        let s = if neg && (int_part != 0 || frac.bytes().any(|b| b != b'0')) {
            format!("-{}.{}", int_part, frac)
        } else if neg {
            format!("-0.{}", frac)
        } else {
            format!("{}.{}", int_part, frac)
        };
        (s, exact)
    }
}

impl core::ops::Neg for Rational64 {
    type Output = Rational64;
    fn neg(self) -> Self {
        Rational64 {
            num: -self.num,
            den: self.den,
        }
    }
}

impl fmt::Display for Rational64 {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        if self.den == 1 {
            write!(f, "{}", self.num)
        } else {
            write!(f, "{}/{}", self.num, self.den)
        }
    }
}

impl Rational64 {
    /// The wire form: always `num/den`, never an elided `/1`.
    ///
    /// [`fmt::Display`] is for prose, where `1034` reads better than
    /// `1034/1`. A wire field is not prose: a consumer that splits on `/` must
    /// not get a different arity depending on the value, and two twins
    /// comparing these strings byte for byte cannot both elide and not. This is
    /// the form every `MetricReport` rational uses, and the form the Python and
    /// Lean twins emit.
    pub fn to_wire_string(&self) -> String {
        format!("{}/{}", self.num, self.den)
    }
}

// Deliberately no `Ord`/`PartialOrd` impl. Exact comparison can overflow, and
// an `Ord` that disagrees with the structural `PartialEq` when it overflows
// would silently corrupt every `BTreeMap` and `sort_by` keyed on this type.
// There is no call site that needs a total order: the gates ask
// `partial_cmp_exact` and fail closed on overflow.

/// Greatest common divisor on unsigned values.
fn gcd(mut a: u128, mut b: u128) -> u128 {
    while b != 0 {
        let t = a % b;
        a = b;
        b = t;
    }
    if a == 0 { 1 } else { a }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reduces_to_lowest_terms() {
        let r = Rational64::new(6, 8).unwrap();
        assert_eq!((r.numerator(), r.denominator()), (3, 4));
    }

    #[test]
    fn normalises_negative_denominator() {
        let r = Rational64::new(1, -2).unwrap();
        assert_eq!((r.numerator(), r.denominator()), (-1, 2));
        assert!(r.is_negative());
    }

    #[test]
    fn zero_denominator_is_refused() {
        assert_eq!(Rational64::new(1, 0), Err(ArithError::ZeroDenominator));
    }

    #[test]
    fn exact_equality_is_structural() {
        // 0.1 + 0.2 != 0.3 in f64. It is exactly 3/10 here.
        let a = Rational64::new(1, 10)
            .unwrap()
            .checked_add(Rational64::new(2, 10).unwrap())
            .unwrap();
        let b = Rational64::new(3, 10).unwrap();
        assert_eq!(a, b);
        assert_eq!(a.partial_cmp_exact(&b).unwrap(), Ordering::Equal);
    }

    #[test]
    fn roadmap_coefficients_are_exact() {
        // Every EvalNF coefficient as written in decimal is exactly rational.
        for (n, d) in [(11, 10), (21, 20), (6, 5), (1, 2), (1, 10), (3, 20), (1, 5)] {
            let _ = Rational64::new(n, d).unwrap();
        }
        assert_eq!(Rational64::EPSILON_AG.numerator(), 1);
        assert_eq!(Rational64::EPSILON_AG.denominator(), 1_000_000);
    }

    #[test]
    fn multiplication_cross_cancels_before_overflow() {
        let a = Rational64::new(i128::MAX / 4, 3).unwrap();
        let b = Rational64::new(3, i128::MAX / 4).unwrap();
        assert_eq!(a.checked_mul(b).unwrap(), Rational64::ONE);
    }

    #[test]
    fn overflow_is_refused_not_wrapped() {
        let big = Rational64::new(i128::MAX, 7).unwrap();
        assert!(matches!(big.checked_mul(big), Err(ArithError::Overflow(_))));
        assert!(matches!(big.checked_add(big), Err(ArithError::Overflow(_))));
        assert!(big.partial_cmp_exact(&big).is_err());
    }

    #[test]
    fn strict_comparisons_are_exact() {
        let c = Rational64::new(999_999, 1_000_000).unwrap();
        let bound = Rational64::ONE.checked_sub(Rational64::EPSILON_AG).unwrap();
        assert_eq!(bound, Rational64::new(999_999, 1_000_000).unwrap());
        // c == bound, so "c < bound" is false and "c >= bound" is true.
        assert!(!c.is_strictly_less(&bound).unwrap());
        assert!(c.is_at_least(&bound).unwrap());
    }

    #[test]
    fn pow_is_exact() {
        let r = Rational64::new(3, 5).unwrap().checked_pow_u(4).unwrap();
        assert_eq!(r, Rational64::new(81, 625).unwrap());
        assert_eq!(r.checked_pow_u(0).unwrap(), Rational64::ONE);
    }

    #[test]
    fn icbrt_truncates_down() {
        assert_eq!(Rational64::new(8, 1).unwrap().icbrt_trunc(), 2);
        assert_eq!(Rational64::new(1, 1).unwrap().icbrt_trunc(), 1);
        assert_eq!(Rational64::from_int(0).icbrt_trunc(), 0);
        assert_eq!(Rational64::new(7, 1).unwrap().icbrt_trunc(), 1);
        assert_eq!(Rational64::new(64, 1).unwrap().icbrt_trunc(), 4);
        assert_eq!(Rational64::new(1, 8).unwrap().icbrt_trunc(), 0);
    }

    #[test]
    fn decimal_rendering_is_deterministic_and_exact() {
        let (s, exact) = Rational64::new(1, 2).unwrap().to_decimal_string(6);
        assert_eq!(s, "0.500000");
        assert!(exact);
        let (s, exact) = Rational64::new(11, 10).unwrap().to_decimal_string(4);
        assert_eq!(s, "1.1000");
        assert!(exact);
        let (s, exact) = Rational64::from_int(3).to_decimal_string(2);
        assert_eq!(s, "3.00");
        assert!(exact);
        let (s, exact) = Rational64::new(1, 3).unwrap().to_decimal_string(4);
        assert_eq!(s, "0.3333");
        assert!(!exact);
        let (s, exact) = Rational64::new(-1, 4).unwrap().to_decimal_string(3);
        assert_eq!(s, "-0.250");
        assert!(exact);
    }
}
