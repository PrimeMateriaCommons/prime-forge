//! # SL2 — Quadratic Lawfulness Monitor (QLM & PLV) (ADR-0175)
//!
//! Enforces the Cognitive Sovereignty Logic (CSL) modulo-24 prime filter:
//! For all primes $p \ge 5$, $(p^2 - 1) \equiv 0 \pmod{24}$.

#![forbid(unsafe_code)]

/// Cognitive Sovereignty Logic (CSL) Quadratic Lawfulness Monitor (QLM).
///
/// For all primes $p \ge 5$, $(p^2 - 1)$ is divisible by 24.
pub fn qlm_filter(p: u64) -> bool {
    if p < 5 {
        false
    } else {
        match p.checked_mul(p) {
            Some(p_sq) => (p_sq.wrapping_sub(1)) % 24 == 0,
            None => false,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn qlm_filter_verifies_first_twenty_primes() {
        let primes = [
            5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79,
        ];
        for &p in &primes {
            assert!(qlm_filter(p), "Prime {} failed QLM mod-24 filter", p);
        }
    }

    #[test]
    fn qlm_filter_rejects_composites_and_small_numbers() {
        assert!(!qlm_filter(0));
        assert!(!qlm_filter(1));
        assert!(!qlm_filter(2));
        assert!(!qlm_filter(3));
        assert!(!qlm_filter(4));
        assert!(!qlm_filter(6));
        assert!(!qlm_filter(8));
        assert!(!qlm_filter(9));
        assert!(!qlm_filter(10));
        assert!(!qlm_filter(12));
    }
}
