//! # L0 Prime Geometry Validator (D4 / ADR-0171)
//!
//! Compiler-side admissibility for prime-locked conservation. A multiset of
//! prime factors is *certified* when every factor is prime and *conserved*
//! when its factor sum does not exceed the bound. The gate checks certification
//! first, then conservation, and fails closed on overflow.
//!
//! The Lean core (`lean/Core/PrimeGeometry.lean`) proves the gate wiring
//! (`evaluate_seal_sound`, `evaluate_over_bound`, `evaluate_uncertified`,
//! `conserved_monotone`); the Kani harnesses below discharge the same wiring
//! over the compiled binary and additionally prove that an uncertified factor
//! (a composite) can never reach a seal.

#![forbid(unsafe_code)]

/// Trial-division primality over `u64`. On symbolic inputs the caller must
/// bound the domain (see the harnesses) so the search terminates quickly.
pub fn validate_prime(n: u64) -> bool {
    if n < 2 {
        return false;
    }
    let mut d: u64 = 2;
    while d.checked_mul(d).map_or(false, |dd| dd <= n) {
        if n % d == 0 {
            return false;
        }
        d += 1;
    }
    true
}

/// Certification: every factor is prime.
pub fn all_certified(factors: &[u64]) -> bool {
    factors.iter().all(|&f| validate_prime(f))
}

/// Checked factor sum; `None` signals overflow (which fails closed).
pub fn factor_sum(factors: &[u64]) -> Option<u64> {
    factors.iter().try_fold(0u64, |acc, &f| acc.checked_add(f))
}

/// Canonical outcomes of the prime-geometry gate.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Decision {
    /// Certified and conserved.
    Seal,
    /// A factor failed primality certification.
    RejUncertifiedPrime,
    /// The factor sum exceeds the conservation bound.
    RejOverBound,
    /// The factor sum overflowed the counter.
    RejOverflow,
}

/// The gate. Certification is checked first, then overflow, then conservation;
/// every rejecting branch is fail-closed.
pub const fn evaluate(certified: bool, overflow: bool, factor_sum: u64, bound: u64) -> Decision {
    if !certified {
        Decision::RejUncertifiedPrime
    } else if overflow {
        Decision::RejOverflow
    } else if factor_sum <= bound {
        Decision::Seal
    } else {
        Decision::RejOverBound
    }
}

/// Evaluate directly from a factor list, preserving the certification-first
/// order of the Lean gate.
pub fn evaluate_factors(factors: &[u64], bound: u64) -> Decision {
    if !all_certified(factors) {
        return Decision::RejUncertifiedPrime;
    }
    match factor_sum(factors) {
        None => Decision::RejOverflow,
        Some(s) => evaluate(true, false, s, bound),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn primality_table() {
        for p in [2u64, 3, 5, 7, 11, 13, 97, 101] {
            assert!(validate_prime(p), "{p} should be prime");
        }
        for c in [0u64, 1, 4, 9, 15, 100, 121] {
            assert!(!validate_prime(c), "{c} should be composite");
        }
    }

    #[test]
    fn conservation_gate_seals_and_rejects() {
        assert_eq!(evaluate_factors(&[2, 3, 5], 10), Decision::Seal);
        assert_eq!(evaluate_factors(&[2, 3, 5], 9), Decision::RejOverBound);
        assert_eq!(evaluate_factors(&[2, 4, 5], 100), Decision::RejUncertifiedPrime);
    }

    #[test]
    fn overflow_fails_closed() {
        assert_eq!(factor_sum(&[u64::MAX, 1]), None);
        assert_eq!(evaluate(true, true, 0, 0), Decision::RejOverflow);
        // Certification is checked first, so an uncertified list reports
        // uncertified even though its sum would also overflow.
        assert_eq!(
            evaluate_factors(&[u64::MAX, u64::MAX], u64::MAX),
            Decision::RejUncertifiedPrime
        );
    }

    #[test]
    fn empty_multiset_is_certified_and_conserved() {
        assert!(all_certified(&[]));
        assert_eq!(evaluate_factors(&[], 0), Decision::Seal);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// D4: an uncertified multiset never seals.
    #[kani::proof]
    fn uncertified_never_seals() {
        let overflow: bool = kani::any();
        let sum: u64 = kani::any();
        let bound: u64 = kani::any();
        assert_ne!(
            evaluate(false, overflow, sum, bound),
            Decision::Seal,
            "D4: uncertified multiset reached a seal"
        );
    }

    /// D4: a seal implies certification, no overflow, and conservation.
    #[kani::proof]
    fn seal_implies_certified_and_conserved() {
        let certified: bool = kani::any();
        let overflow: bool = kani::any();
        let sum: u64 = kani::any();
        let bound: u64 = kani::any();
        if evaluate(certified, overflow, sum, bound) == Decision::Seal {
            assert!(certified, "D4: seal without certification");
            assert!(!overflow, "D4: seal despite overflow");
            assert!(sum <= bound, "D4: seal without conservation");
        }
    }

    /// D4: an over-bound certified multiset is rejected.
    #[kani::proof]
    fn over_bound_rejected() {
        let sum: u64 = kani::any();
        let bound: u64 = kani::any();
        kani::assume(bound < sum);
        assert_ne!(
            evaluate(true, false, sum, bound),
            Decision::Seal,
            "D4: over-bound multiset sealed"
        );
    }

    /// D4: overflow fails closed.
    #[kani::proof]
    fn overflow_fails_closed() {
        let sum: u64 = kani::any();
        let bound: u64 = kani::any();
        assert_ne!(evaluate(true, true, sum, bound), Decision::Seal);
    }

    /// D4: conservation is monotone in the bound.
    #[kani::proof]
    fn conservation_monotone() {
        let certified: bool = kani::any();
        let overflow: bool = kani::any();
        let sum: u64 = kani::any();
        let b1: u64 = kani::any();
        let b2: u64 = kani::any();
        kani::assume(b1 <= b2);
        if evaluate(certified, overflow, sum, b1) == Decision::Seal {
            assert_eq!(evaluate(certified, overflow, sum, b2), Decision::Seal);
        }
    }

    /// D4: a composite factor in a bounded multiset is rejected.
    #[kani::proof]
    #[kani::unwind(20)]
    fn composite_factor_never_seals() {
        let a: u8 = kani::any();
        let b: u8 = kani::any();
        kani::assume(!validate_prime(a as u64));
        let factors = [a as u64, b as u64];
        assert_ne!(
            evaluate_factors(&factors, u64::MAX),
            Decision::Seal,
            "D4: composite factor reached a seal"
        );
    }
}
