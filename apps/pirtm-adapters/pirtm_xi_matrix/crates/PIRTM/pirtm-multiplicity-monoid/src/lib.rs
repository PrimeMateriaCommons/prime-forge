//! # PIRTM Multiplicity·Prime Monoid (M1 / ADR-0172)
//!
//! Runtime mirror of `lean/Multiplicity/PrimeMonoid.lean`. A composite object is
//! encoded as the product of prime powers `∏ pᵢ ^ nᵢ` over a vector of *distinct*
//! certified primes. The encoding is:
//!
//! * a monoid homomorphism — componentwise exponent addition maps to integer
//!   multiplication ([`encode`] of [`add_exps`] equals the product of encodings);
//! * collision-free — distinct exponent profiles over distinct primes never
//!   share an encoding ([`encode`] is injective);
//! * order-reflecting — componentwise containment ([`le_exps`]) holds iff the
//!   encoding divides ([`divides`]).
//!
//! Division of labour across the two verification layers:
//! * `lean/Multiplicity/PrimeMonoid.lean` proves the corresponding theorems for
//!   *arbitrary* primes and exponents (`enc_add`, `enc_injective`,
//!   `enc_dvd_iff_leExps`, `enc_is_monoid_iso`).
//! * The Kani harnesses at the bottom of this file discharge the same
//!   obligations over the compiled binary within a bounded envelope.
//!
//! Fail-closed discipline: [`encode`] and [`add_exps`] return `None` on any
//! overflow or length mismatch; a `None` is a rejection, never a silent wrap.
//! Primes are only constructible through [`Prime::new`], which rejects any value
//! outside the certified table.

#![forbid(unsafe_code)]

/// The certified prime table. Membership is the admission test for [`Prime`].
/// Extending the table is an ADR-governed change (see ADR-0172 M1).
pub const CERTIFIED_PRIMES: [u64; 6] = [2, 3, 5, 7, 11, 13];

/// A prime natural number, guaranteed by construction to lie in the certified
/// table. The private field prevents forging a composite as a `Prime`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Prime(u64);

impl Prime {
    /// Admits `n` iff it is a certified prime; otherwise `None` (fail-closed).
    pub const fn new(n: u64) -> Option<Prime> {
        if n == 2 || n == 3 || n == 5 || n == 7 || n == 11 || n == 13 {
            Some(Prime(n))
        } else {
            None
        }
    }

    /// The underlying value.
    pub const fn value(self) -> u64 {
        self.0
    }
}

/// Encodes an exponent profile as `∏ pᵢ ^ eᵢ`.
///
/// Returns `None` if the two slices differ in length or if any prime power or
/// partial product overflows `u64` (fail-closed).
pub fn encode(primes: &[Prime], exps: &[u64]) -> Option<u64> {
    if primes.len() != exps.len() {
        return None;
    }
    let mut acc: u64 = 1;
    for i in 0..primes.len() {
        let factor = primes[i].value().checked_pow(u32::try_from(exps[i]).ok()?)?;
        acc = acc.checked_mul(factor)?;
    }
    Some(acc)
}

/// Componentwise exponent addition — the monoid operation on exponent profiles.
///
/// Returns `None` on length mismatch or `u64` overflow (fail-closed).
pub fn add_exps(a: &[u64], b: &[u64]) -> Option<Vec<u64>> {
    if a.len() != b.len() {
        return None;
    }
    let mut out = Vec::with_capacity(a.len());
    for i in 0..a.len() {
        out.push(a[i].checked_add(b[i])?);
    }
    Some(out)
}

/// Componentwise `≤` — the containment order on exponent profiles. Two profiles
/// are comparable only when they have equal length.
pub fn le_exps(a: &[u64], b: &[u64]) -> bool {
    a.len() == b.len() && a.iter().zip(b.iter()).all(|(x, y)| x <= y)
}

/// Exact divisibility `a ∣ b` on `u64`, total and fail-closed on `a == 0`.
pub fn divides(a: u64, b: u64) -> bool {
    a != 0 && b % a == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn p(n: u64) -> Prime {
        Prime::new(n).expect("certified prime")
    }

    #[test]
    fn only_certified_primes_admitted() {
        assert!(Prime::new(2).is_some());
        assert!(Prime::new(13).is_some());
        assert!(Prime::new(1).is_none());
        assert!(Prime::new(4).is_none());
        assert!(Prime::new(15).is_none());
    }

    #[test]
    fn encode_is_product_of_prime_powers() {
        assert_eq!(encode(&[p(2)], &[10]), Some(1024));
        assert_eq!(encode(&[p(2), p(3)], &[1, 2]), Some(18));
        assert_eq!(encode(&[p(2), p(5)], &[3, 0]), Some(8));
        assert_eq!(encode(&[], &[]), Some(1));
    }

    #[test]
    fn encode_length_mismatch_fails_closed() {
        assert_eq!(encode(&[p(2), p(3)], &[1]), None);
    }

    #[test]
    fn encode_overflow_fails_closed() {
        assert_eq!(encode(&[p(2)], &[64]), None);
    }

    #[test]
    fn homomorphism_additive_to_multiplicative() {
        let primes = [p(2), p(3)];
        let a = [1u64, 2];
        let b = [2u64, 1];
        let sum = add_exps(&a, &b).unwrap();
        let lhs = encode(&primes, &sum).unwrap();
        let rhs = encode(&primes, &a).unwrap() * encode(&primes, &b).unwrap();
        assert_eq!(lhs, rhs);
    }

    #[test]
    fn collision_free_on_small_profiles() {
        let primes = [p(2), p(3)];
        assert_ne!(encode(&primes, &[1, 0]), encode(&primes, &[0, 1]));
        assert_eq!(encode(&primes, &[3, 2]), encode(&primes, &[3, 2]));
    }

    #[test]
    fn containment_matches_divisibility() {
        let primes = [p(2), p(3)];
        let lo = [1u64, 1];
        let hi = [2u64, 3];
        assert!(le_exps(&lo, &hi));
        let e_lo = encode(&primes, &lo).unwrap();
        let e_hi = encode(&primes, &hi).unwrap();
        assert!(divides(e_lo, e_hi));
        assert!(!divides(e_hi, e_lo));
    }

    #[test]
    fn add_exps_overflow_fails_closed() {
        assert_eq!(add_exps(&[u64::MAX], &[1]), None);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    fn p2() -> Prime {
        Prime::new(2).unwrap()
    }
    fn p3() -> Prime {
        Prime::new(3).unwrap()
    }

    /// M1 collision-freedom: over two distinct primes and any bounded exponent
    /// profiles, equal encodings force equal profiles. Binary replay of
    /// `enc_injective`.
    #[kani::proof]
    #[kani::unwind(6)]
    fn encode_is_collision_free() {
        let (a, b, c, d): (u64, u64, u64, u64) =
            (kani::any(), kani::any(), kani::any(), kani::any());
        kani::assume(a <= 4 && b <= 4 && c <= 4 && d <= 4);
        let primes = [p2(), p3()];
        let x = encode(&primes, &[a, b]).unwrap();
        let y = encode(&primes, &[c, d]).unwrap();
        if x == y {
            assert!(a == c && b == d, "M1: distinct profiles collided");
        }
    }

    /// M1 homomorphism: `enc(add_exps(a, b)) == enc(a) * enc(b)` within the
    /// bounded envelope. Binary replay of `enc_add`.
    #[kani::proof]
    #[kani::unwind(6)]
    fn encode_is_monoid_homomorphism() {
        let (a, b, c, d): (u64, u64, u64, u64) =
            (kani::any(), kani::any(), kani::any(), kani::any());
        kani::assume(a <= 4 && b <= 4 && c <= 4 && d <= 4);
        let primes = [p2(), p3()];
        let sum = add_exps(&[a, b], &[c, d]).unwrap();
        let lhs = encode(&primes, &sum).unwrap();
        let rhs = encode(&primes, &[a, b]).unwrap() * encode(&primes, &[c, d]).unwrap();
        assert!(lhs == rhs, "M1: homomorphism law violated");
    }

    /// M1 containment: componentwise `≤` implies the encoding divides. Binary
    /// replay of the forward direction of `enc_dvd_iff_leExps`.
    #[kani::proof]
    #[kani::unwind(6)]
    fn containment_implies_divisibility() {
        let (a, b, c, d): (u64, u64, u64, u64) =
            (kani::any(), kani::any(), kani::any(), kani::any());
        kani::assume(a <= 4 && b <= 4 && c <= 4 && d <= 4);
        kani::assume(le_exps(&[a, b], &[c, d]));
        let primes = [p2(), p3()];
        let lo = encode(&primes, &[a, b]).unwrap();
        let hi = encode(&primes, &[c, d]).unwrap();
        assert!(divides(lo, hi), "M1: containment did not imply divisibility");
    }

    /// M1 fail-closed: an exponent at or beyond the `u64` power boundary is
    /// rejected rather than silently wrapped.
    #[kani::proof]
    fn encode_overflow_is_rejected() {
        let e: u64 = kani::any();
        kani::assume(e >= 64 && e <= 1 << 20);
        assert!(
            encode(&[p2()], &[e]).is_none(),
            "M1: overflow not rejected"
        );
    }

    /// M1 inter-prime non-divisibility: a certified prime outside the profile
    /// never divides the encoding. Binary counterpart of `not_dvd_enc` for the
    /// `{2, 3}` instance.
    #[kani::proof]
    #[kani::unwind(6)]
    fn absent_prime_does_not_divide() {
        let b: u64 = kani::any();
        kani::assume(b <= 20);
        let value = encode(&[p3()], &[b]).unwrap();
        assert!(
            !divides(p2().value(), value),
            "M1: absent prime divided the encoding"
        );
    }
}
