//! Cultural Mathematics Multiplicity Integration — Universal Modular Symmetries,
//! Ethnomathematical Operator Algebras, and Non-Abelian Discrete Traversal Engines (ADR-0191).
//!
//! Provides:
//! 1. Babylonian sexagesimal residue reduction and bounded integer square root approximations.
//! 2. Vedic Ekadhikena Purvena squaring, Nikhilam multiplication, and contractive fractional feedback.
//! 3. Chinese Remainder Theorem residue feedback operator.
//! 4. Egyptian binary doubling multiplication.
//! 5. Pythagorean Diophantine triple validation.
//! 6. Aboriginal Australian 8-subsection Dihedral group D₄ kinship symmetries,
//!    marriage involution, matrilineal descent cycles, and non-Abelian commutator evaluation.

#![forbid(unsafe_code)]

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CulturalMathError {
    DivisionByZero,
    IntegerOverflow,
    InvalidSkinIndex,
    ContractivityViolation,
    InvalidBound,
}

/// Babylonian sexagesimal reduction: `n % 60`.
#[inline]
pub fn babylonian_mod60(n: u64) -> u64 {
    n % 60
}

/// Bounded single-step Babylonian square root approximation:
/// $(x + S / x) / 2 \le S$ for all $1 \le x \le S$.
pub fn babylonian_sqrt_step(s: u64, x: u64) -> Result<u64, CulturalMathError> {
    if x == 0 {
        return Err(CulturalMathError::DivisionByZero);
    }
    if x > s {
        return Err(CulturalMathError::InvalidBound);
    }
    let div = s.checked_div(x).ok_or(CulturalMathError::DivisionByZero)?;
    let sum = x.checked_add(div).ok_or(CulturalMathError::IntegerOverflow)?;
    Ok(sum / 2)
}

/// Vedic Ekadhikena Purvena squaring for numbers ending in 5:
/// $x = 10n + 5 \implies x^2 = 100 n(n + 1) + 25$.
pub fn vedic_ekadhikena5(x: u64) -> Result<u64, CulturalMathError> {
    if x % 10 != 5 {
        return Err(CulturalMathError::InvalidBound);
    }
    let n = x / 10;
    let n_plus_1 = n.checked_add(1).ok_or(CulturalMathError::IntegerOverflow)?;
    let prefix = n.checked_mul(n_plus_1).ok_or(CulturalMathError::IntegerOverflow)?;
    let scaled = prefix.checked_mul(100).ok_or(CulturalMathError::IntegerOverflow)?;
    scaled.checked_add(25).ok_or(CulturalMathError::IntegerOverflow)
}

/// Vedic Nikhilam multiplication identity:
/// $(base + a)(base + b) = base^2 + base(a + b) + ab$.
pub fn vedic_nikhilam_mul(a: i64, b: i64, base: i64) -> Result<i64, CulturalMathError> {
    let base_sq = base.checked_mul(base).ok_or(CulturalMathError::IntegerOverflow)?;
    let sum_ab = a.checked_add(b).ok_or(CulturalMathError::IntegerOverflow)?;
    let base_sum = base.checked_mul(sum_ab).ok_or(CulturalMathError::IntegerOverflow)?;
    let prod_ab = a.checked_mul(b).ok_or(CulturalMathError::IntegerOverflow)?;

    let first = base_sq.checked_add(base_sum).ok_or(CulturalMathError::IntegerOverflow)?;
    first.checked_add(prod_ab).ok_or(CulturalMathError::IntegerOverflow)
}

/// Vedic contractive fractional update:
/// When $a \le b$ and $b \ge 1$, $\lfloor M_t \cdot a / b \rfloor \le M_t$.
pub fn vedic_fractional_feedback(mt: u64, a: u64, b: u64) -> Result<u64, CulturalMathError> {
    if b == 0 {
        return Err(CulturalMathError::DivisionByZero);
    }
    if a > b {
        return Err(CulturalMathError::ContractivityViolation);
    }
    let prod = mt.checked_mul(a).ok_or(CulturalMathError::IntegerOverflow)?;
    let result = prod / b;
    if result > mt {
        return Err(CulturalMathError::ContractivityViolation);
    }
    Ok(result)
}

/// Chinese Remainder residue feedback operator:
/// $L + \alpha(L \pmod n)$.
/// When $L < n$ and $\alpha \ge 1$, strictly bounded by $n(\alpha + 1)$.
pub fn chinese_crt_feedback(l: u64, alpha: u64, n: u64) -> Result<u64, CulturalMathError> {
    if n == 0 {
        return Err(CulturalMathError::DivisionByZero);
    }
    let rem = l % n;
    let feedback = alpha.checked_mul(rem).ok_or(CulturalMathError::IntegerOverflow)?;
    l.checked_add(feedback).ok_or(CulturalMathError::IntegerOverflow)
}

/// Egyptian doubling-multiplication (Russian peasant / ancient Egyptian algorithm):
/// Computes $a \times b$ via successive doubling and halving.
pub fn egyptian_doubling_mul(mut a: u64, mut b: u64) -> Result<u64, CulturalMathError> {
    let mut acc: u64 = 0;
    while a > 0 {
        if a & 1 == 1 {
            acc = acc.checked_add(b).ok_or(CulturalMathError::IntegerOverflow)?;
        }
        a >>= 1;
        if a > 0 {
            b = b.checked_mul(2).ok_or(CulturalMathError::IntegerOverflow)?;
        }
    }
    Ok(acc)
}

/// Pythagorean triple validator: $a^2 + b^2 = c^2$.
pub fn verify_pythagorean_triple(a: u64, b: u64, c: u64) -> Result<bool, CulturalMathError> {
    let a_sq = a.checked_mul(a).ok_or(CulturalMathError::IntegerOverflow)?;
    let b_sq = b.checked_mul(b).ok_or(CulturalMathError::IntegerOverflow)?;
    let c_sq = c.checked_mul(c).ok_or(CulturalMathError::IntegerOverflow)?;
    let sum_sq = a_sq.checked_add(b_sq).ok_or(CulturalMathError::IntegerOverflow)?;
    Ok(sum_sq == c_sq)
}

/// Aboriginal 8-subsection Marriage Operator ($M$):
/// Involution swapping horizontally across matrimoieties:
/// Cycle 1: {0, 3, 1, 2} (skins {1, 4, 2, 3}) ↔ Cycle 2: {4, 6, 5, 7} (skins {5, 7, 6, 8}).
/// $0 \leftrightarrow 4, 1 \leftrightarrow 5, 2 \leftrightarrow 6, 3 \leftrightarrow 7$.
pub fn aboriginal_marriage_op(skin: u8) -> Result<u8, CulturalMathError> {
    match skin {
        0 => Ok(4),
        1 => Ok(5),
        2 => Ok(6),
        3 => Ok(7),
        4 => Ok(0),
        5 => Ok(1),
        6 => Ok(2),
        7 => Ok(3),
        _ => Err(CulturalMathError::InvalidSkinIndex),
    }
}

/// Aboriginal 8-subsection Matrilineal Descent Operator ($L$):
/// Cyclical 4-step shift within matrimoieties:
/// Cycle 1: $0 \to 3 \to 1 \to 2 \to 0$ (skins $1 \to 4 \to 2 \to 3 \to 1$).
/// Cycle 2: $4 \to 6 \to 5 \to 7 \to 4$ (skins $5 \to 7 \to 6 \to 8 \to 5$).
pub fn aboriginal_descent_op(skin: u8) -> Result<u8, CulturalMathError> {
    match skin {
        0 => Ok(3),
        1 => Ok(2),
        2 => Ok(0),
        3 => Ok(1),
        4 => Ok(6),
        5 => Ok(7),
        6 => Ok(5),
        7 => Ok(4),
        _ => Err(CulturalMathError::InvalidSkinIndex),
    }
}

/// Evaluate whether the non-Abelian commutator does not vanish on a given skin index:
/// $(M \circ L)(s) \ne (L \circ M)(s)$.
pub fn aboriginal_commutator_eval(skin: u8) -> Result<(u8, u8, bool), CulturalMathError> {
    let ml = aboriginal_marriage_op(aboriginal_descent_op(skin)?)?;
    let lm = aboriginal_descent_op(aboriginal_marriage_op(skin)?)?;
    Ok((ml, lm, ml != lm))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_babylonian_mod60_periodicity() {
        assert_eq!(babylonian_mod60(0), 0);
        assert_eq!(babylonian_mod60(59), 59);
        assert_eq!(babylonian_mod60(60), 0);
        assert_eq!(babylonian_mod60(125), 5);
        assert_eq!(babylonian_mod60(125 + 60), babylonian_mod60(125));
    }

    #[test]
    fn test_babylonian_sqrt_bounded() {
        assert_eq!(babylonian_sqrt_step(25, 5).unwrap(), 5);
        assert_eq!(babylonian_sqrt_step(100, 10).unwrap(), 10);
        // Step from x=1 towards S=25: (1 + 25/1)/2 = 13 <= 25
        let step1 = babylonian_sqrt_step(25, 1).unwrap();
        assert_eq!(step1, 13);
        assert!(step1 <= 25);
    }

    #[test]
    fn test_vedic_ekadhikena_exact() {
        assert_eq!(vedic_ekadhikena5(15).unwrap(), 225);
        assert_eq!(vedic_ekadhikena5(25).unwrap(), 625);
        assert_eq!(vedic_ekadhikena5(35).unwrap(), 1225);
        assert_eq!(vedic_ekadhikena5(45).unwrap(), 2025);
        assert_eq!(vedic_ekadhikena5(105).unwrap(), 11025);
    }

    #[test]
    fn test_vedic_nikhilam_identity() {
        // (100 + 4) * (100 + 7) = 104 * 107 = 11128
        let result = vedic_nikhilam_mul(4, 7, 100).unwrap();
        assert_eq!(result, 11128);
        assert_eq!(result, (100 + 4) * (100 + 7));
    }

    #[test]
    fn test_vedic_fractional_contraction() {
        let mt = 1000;
        let contracted = vedic_fractional_feedback(mt, 3, 4).unwrap();
        assert_eq!(contracted, 750);
        assert!(contracted <= mt);

        let equal = vedic_fractional_feedback(mt, 5, 5).unwrap();
        assert_eq!(equal, mt);

        // Violation when a > b
        assert_eq!(
            vedic_fractional_feedback(mt, 5, 4),
            Err(CulturalMathError::ContractivityViolation)
        );
    }

    #[test]
    fn test_chinese_crt_feedback_bounds() {
        let n = 10;
        let alpha = 2;
        let l = 7;
        let feedback = chinese_crt_feedback(l, alpha, n).unwrap();
        assert_eq!(feedback, 7 + 2 * (7 % 10)); // 7 + 14 = 21
        assert!(feedback < n * (alpha + 1)); // 21 < 30
    }

    #[test]
    fn test_egyptian_doubling_matches_product() {
        assert_eq!(egyptian_doubling_mul(12, 15).unwrap(), 180);
        assert_eq!(egyptian_doubling_mul(37, 49).unwrap(), 1813);
        assert_eq!(egyptian_doubling_mul(0, 100).unwrap(), 0);
        assert_eq!(egyptian_doubling_mul(100, 0).unwrap(), 0);
    }

    #[test]
    fn test_pythagorean_triples() {
        assert!(verify_pythagorean_triple(3, 4, 5).unwrap());
        assert!(verify_pythagorean_triple(5, 12, 13).unwrap());
        assert!(verify_pythagorean_triple(8, 15, 17).unwrap());
        assert!(!verify_pythagorean_triple(3, 4, 6).unwrap());
    }

    #[test]
    fn test_aboriginal_kinship_invariants() {
        // M^2 = I for all skins
        for skin in 0..8 {
            let m1 = aboriginal_marriage_op(skin).unwrap();
            let m2 = aboriginal_marriage_op(m1).unwrap();
            assert_eq!(m2, skin);
        }

        // L^4 = I for all skins
        for skin in 0..8 {
            let mut current = skin;
            for _ in 0..4 {
                current = aboriginal_descent_op(current).unwrap();
            }
            assert_eq!(current, skin);
        }

        // Non-Abelian Commutator [M, L] != 0 on skin 0 (skin 1)
        let (ml, lm, non_vanishing) = aboriginal_commutator_eval(0).unwrap();
        assert_eq!(ml, 7); // skin 8
        assert_eq!(lm, 6); // skin 7
        assert!(non_vanishing);
    }

    #[test]
    fn test_fail_closed_error_conditions() {
        assert_eq!(
            babylonian_sqrt_step(10, 0),
            Err(CulturalMathError::DivisionByZero)
        );
        assert_eq!(
            babylonian_sqrt_step(10, 20),
            Err(CulturalMathError::InvalidBound)
        );
        assert_eq!(
            aboriginal_marriage_op(8),
            Err(CulturalMathError::InvalidSkinIndex)
        );
        assert_eq!(
            aboriginal_descent_op(9),
            Err(CulturalMathError::InvalidSkinIndex)
        );
    }
}
