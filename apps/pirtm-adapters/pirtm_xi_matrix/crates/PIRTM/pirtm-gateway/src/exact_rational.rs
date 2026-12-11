//! Exact rational arithmetic substrate eliminating floating-point non-determinism.
//!
//! Provides [`ExactRational`], an exact representation of $q \in \mathbb{Q}$ as a signed
//! integer numerator and strictly positive integer denominator ($den \ge 1$).
//! Cross-multiplication comparisons and arithmetic are performed via `i128` to prevent
//! arithmetic overflow on 64-bit boundaries.

use core::cmp::Ordering;
use core::fmt;
use serde::{Deserialize, Deserializer, Serialize, Serializer};

/// Errors arising during exact rational arithmetic.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum RationalError {
    /// Attempted to construct a rational with zero denominator.
    ZeroDenominator,
    /// Arithmetic overflow during arithmetic operation.
    Overflow,
    /// Division by zero rational.
    DivisionByZero,
}

impl fmt::Display for RationalError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            RationalError::ZeroDenominator => write!(f, "denominator must be strictly positive (den >= 1)"),
            RationalError::Overflow => write!(f, "arithmetic overflow during rational operation"),
            RationalError::DivisionByZero => write!(f, "attempted division by rational zero"),
        }
    }
}

impl std::error::Error for RationalError {}

/// An exact rational number representing `num / den` with `den >= 1`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct ExactRational {
    num: i64,
    den: u64,
}

impl ExactRational {
    /// Creates a new `ExactRational`. Returns an error if `den == 0`.
    pub const fn new_raw(num: i64, den: u64) -> Result<Self, RationalError> {
        if den == 0 {
            Err(RationalError::ZeroDenominator)
        } else {
            Ok(Self { num, den })
        }
    }

    /// Creates a new reduced `ExactRational` in lowest terms.
    pub fn new(num: i64, den: u64) -> Result<Self, RationalError> {
        if den == 0 {
            return Err(RationalError::ZeroDenominator);
        }
        if num == 0 {
            return Ok(Self { num: 0, den: 1 });
        }
        let gcd = gcd64(num.unsigned_abs(), den);
        let num_reduced = num / (gcd as i64);
        let den_reduced = den / gcd;
        Ok(Self {
            num: num_reduced,
            den: den_reduced,
        })
    }

    /// The signed numerator.
    pub const fn num(&self) -> i64 {
        self.num
    }

    /// The strictly positive denominator ($den \ge 1$).
    pub const fn den(&self) -> u64 {
        self.den
    }

    /// Exact rational zero ($0 / 1$).
    pub const fn zero() -> Self {
        Self { num: 0, den: 1 }
    }

    /// Exact rational one ($1 / 1$).
    pub const fn one() -> Self {
        Self { num: 1, den: 1 }
    }

    /// Creates an exact rational from an integer ($n / 1$).
    pub const fn from_int(n: i64) -> Self {
        Self { num: n, den: 1 }
    }

    /// Returns true if this rational is strictly positive ($num > 0$).
    pub const fn is_positive(&self) -> bool {
        self.num > 0
    }

    /// Returns true if this rational is strictly less than one ($q < 1$).
    pub fn lt_one(&self) -> bool {
        (self.num as i128) < (self.den as i128)
    }

    /// Compares two exact rationals using integer cross-multiplication:
    /// $a \le b \iff a.num \cdot b.den \le b.num \cdot a.den$.
    pub fn compare(&self, other: &Self) -> Ordering {
        let left = (self.num as i128) * (other.den as i128);
        let right = (other.num as i128) * (self.den as i128);
        left.cmp(&right)
    }

    /// Exact rational addition.
    pub fn checked_add(&self, other: &Self) -> Result<Self, RationalError> {
        let num1 = (self.num as i128) * (other.den as i128);
        let num2 = (other.num as i128) * (self.den as i128);
        let num = num1 + num2;
        let den = (self.den as u128) * (other.den as u128);

        let gcd_val = gcd128(num.unsigned_abs(), den);
        let reduced_num = num / (gcd_val as i128);
        let reduced_den = den / gcd_val;

        if reduced_num > i64::MAX as i128 || reduced_num < i64::MIN as i128 || reduced_den > u64::MAX as u128 {
            return Err(RationalError::Overflow);
        }

        Ok(Self {
            num: reduced_num as i64,
            den: reduced_den as u64,
        })
    }

    /// Exact rational subtraction: `self - other`.
    pub fn checked_sub(&self, other: &Self) -> Result<Self, RationalError> {
        let num1 = (self.num as i128) * (other.den as i128);
        let num2 = (other.num as i128) * (self.den as i128);
        let num = num1 - num2;
        let den = (self.den as u128) * (other.den as u128);

        let gcd_val = gcd128(num.unsigned_abs(), den);
        let reduced_num = num / (gcd_val as i128);
        let reduced_den = den / gcd_val;

        if reduced_num > i64::MAX as i128 || reduced_num < i64::MIN as i128 || reduced_den > u64::MAX as u128 {
            return Err(RationalError::Overflow);
        }

        Ok(Self {
            num: reduced_num as i64,
            den: reduced_den as u64,
        })
    }

    /// Exact rational multiplication: `self * other`.
    pub fn checked_mul(&self, other: &Self) -> Result<Self, RationalError> {
        let num = (self.num as i128) * (other.num as i128);
        let den = (self.den as u128) * (other.den as u128);

        let gcd_val = gcd128(num.unsigned_abs(), den);
        let reduced_num = num / (gcd_val as i128);
        let reduced_den = den / gcd_val;

        if reduced_num > i64::MAX as i128 || reduced_num < i64::MIN as i128 || reduced_den > u64::MAX as u128 {
            return Err(RationalError::Overflow);
        }

        Ok(Self {
            num: reduced_num as i64,
            den: reduced_den as u64,
        })
    }

    /// Exact rational division: `self / other`.
    pub fn checked_div(&self, other: &Self) -> Result<Self, RationalError> {
        if other.num == 0 {
            return Err(RationalError::DivisionByZero);
        }
        let sign = if other.num < 0 { -1i128 } else { 1i128 };
        let num = (self.num as i128) * (other.den as i128) * sign;
        let den = (self.den as u128) * (other.num.unsigned_abs() as u128);

        let gcd_val = gcd128(num.unsigned_abs(), den);
        let reduced_num = num / (gcd_val as i128);
        let reduced_den = den / gcd_val;

        if reduced_num > i64::MAX as i128 || reduced_num < i64::MIN as i128 || reduced_den > u64::MAX as u128 {
            return Err(RationalError::Overflow);
        }

        Ok(Self {
            num: reduced_num as i64,
            den: reduced_den as u64,
        })
    }
}

impl PartialOrd for ExactRational {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.compare(other))
    }
}

impl Ord for ExactRational {
    fn cmp(&self, other: &Self) -> Ordering {
        self.compare(other)
    }
}

impl fmt::Display for ExactRational {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}/{}", self.num, self.den)
    }
}

#[derive(Serialize, Deserialize)]
struct ExactRationalWire {
    num: i64,
    den: u64,
}

impl Serialize for ExactRational {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        ExactRationalWire {
            num: self.num,
            den: self.den,
        }
        .serialize(serializer)
    }
}

impl<'de> Deserialize<'de> for ExactRational {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: Deserializer<'de>,
    {
        let wire = ExactRationalWire::deserialize(deserializer)?;
        ExactRational::new_raw(wire.num, wire.den).map_err(serde::de::Error::custom)
    }
}

const fn gcd64(mut a: u64, mut b: u64) -> u64 {
    while b != 0 {
        let t = b;
        b = a % b;
        a = t;
    }
    a
}

const fn gcd128(mut a: u128, mut b: u128) -> u128 {
    while b != 0 {
        let t = b;
        b = a % b;
        a = t;
    }
    a
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_rational_ordering_and_cross_mul() {
        let r1 = ExactRational::new(1, 3).unwrap();
        let r2 = ExactRational::new(1, 2).unwrap();
        assert!(r1 < r2);

        let r3 = ExactRational::new(2, 6).unwrap();
        assert_eq!(r1, r3);

        let r_neg = ExactRational::new(-1, 2).unwrap();
        assert!(r_neg < r1);
    }

    #[test]
    fn test_zero_denominator_rejected() {
        assert!(matches!(
            ExactRational::new(1, 0),
            Err(RationalError::ZeroDenominator)
        ));
    }

    #[test]
    fn test_subtraction_and_contractivity() {
        let q = ExactRational::new(3, 4).unwrap();
        let eps = ExactRational::new(1, 5).unwrap();
        let one = ExactRational::one();
        let bound = one.checked_sub(&eps).unwrap();
        assert!(q <= bound);
        assert!(q.lt_one());
    }

    #[test]
    fn test_serde_roundtrip() {
        let original = ExactRational::new(355, 113).unwrap();
        let json = serde_json::to_string(&original).unwrap();
        let deserialized: ExactRational = serde_json::from_str(&json).unwrap();
        assert_eq!(original, deserialized);
    }
}
