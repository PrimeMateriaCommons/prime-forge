//! Kani Bounded Model Checking (BMC) Harnesses for Cultural Mathematics (ADR-0191)
//!
//! Verifies:
//! 1. `verify_babylonian_sqrt_bounded_soundness`: Integer square root step is monotonically bounded by S.
//! 2. `verify_vedic_fractional_contractivity_soundness`: Contractive fractional update guarantees <= mt.
//! 3. `verify_chinese_crt_feedback_bounded_soundness`: Residue feedback is strictly bounded by n(α + 1).
//! 4. `verify_aboriginal_kinship_invariants_soundness`: Group invariants M² = I, L⁴ = I, and non-vanishing commutator.

#[cfg(kani)]
mod bmc_proofs {
    use crate::cultural_math::*;

    #[kani::proof]
    fn verify_babylonian_sqrt_bounded_soundness() {
        let s: u64 = kani::any();
        let x: u64 = kani::any();

        kani::assume(s >= 1 && s <= 100);
        kani::assume(x >= 1 && x <= s);

        let res = babylonian_sqrt_step(s, x);
        assert!(res.is_ok());
        let next_x = res.unwrap();
        assert!(next_x <= s);
    }

    #[kani::proof]
    fn verify_vedic_fractional_contractivity_soundness() {
        let mt: u64 = kani::any();
        let a: u64 = kani::any();
        let b: u64 = kani::any();

        kani::assume(mt <= 100);
        kani::assume(b >= 1 && b <= 30);
        kani::assume(a <= b);

        let res = vedic_fractional_feedback(mt, a, b);
        assert!(res.is_ok());
        assert!(res.unwrap() <= mt);
    }

    #[kani::proof]
    fn verify_chinese_crt_feedback_bounded_soundness() {
        let l: u64 = kani::any();
        let alpha: u64 = kani::any();
        let n: u64 = kani::any();

        kani::assume(n >= 1 && n <= 100);
        kani::assume(l < n);
        kani::assume(alpha >= 1 && alpha <= 50);

        let res = chinese_crt_feedback(l, alpha, n);
        assert!(res.is_ok());
        let val = res.unwrap();
        assert!(val < n * (alpha + 1));
    }

    #[kani::proof]
    fn verify_aboriginal_kinship_invariants_soundness() {
        let skin: u8 = kani::any();
        kani::assume(skin < 8);

        // Involution M^2 = I
        let m1 = aboriginal_marriage_op(skin).unwrap();
        let m2 = aboriginal_marriage_op(m1).unwrap();
        assert_eq!(m2, skin);

        // Order 4: L^4 = I
        let l1 = aboriginal_descent_op(skin).unwrap();
        let l2 = aboriginal_descent_op(l1).unwrap();
        let l3 = aboriginal_descent_op(l2).unwrap();
        let l4 = aboriginal_descent_op(l3).unwrap();
        assert_eq!(l4, skin);

        // Commutator non-vanishing check on index 0
        if skin == 0 {
            let (_, _, non_vanishing) = aboriginal_commutator_eval(0).unwrap();
            assert!(non_vanishing);
        }
    }
}
