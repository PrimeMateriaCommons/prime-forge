//! Kani Bounded Model Checking (BMC) Harnesses for Spectral Triples (ADR-0189)
//!
//! Verifies:
//! 1. `verify_collinear_singularity_soundness`: Vanishing of Gram determinant for all collinear metrics.
//! 2. `verify_euclidean_positive_definiteness`: Positive definiteness of canonical Euclidean metric.
//! 3. `verify_c6_multiplicity_lifting_soundness`: Collinear metric realizability and supremum bound <= 7.
//! 4. `verify_c6_channel_isolation_soundness`: Orthogonal channel decoupling and dimension invariant.

#[cfg(kani)]
mod bmc_proofs {
    use crate::spectral_triple::*;

    #[kani::proof]
    fn verify_collinear_singularity_soundness() {
        let d12: i64 = kani::any();
        let d23: i64 = kani::any();

        kani::assume(d12 >= 1 && d12 <= 100);
        kani::assume(d23 >= 1 && d23 <= 100);

        let res = verify_collinear_singularity(d12, d23);
        assert!(res.is_ok());
        assert_eq!(res.unwrap(), true);
    }

    #[kani::proof]
    fn verify_euclidean_positive_definiteness() {
        let det = compute_gram_determinant(3, 5, 4);
        assert!(det.is_ok());
        let val = det.unwrap();
        assert_eq!(val, 576);
        assert!(val > 0);
    }

    #[kani::proof]
    fn verify_c6_multiplicity_lifting_soundness() {
        // 1. Verify saturating observable achieves exact collinear distance 7
        let a_star = Observable3::new(0, 3, 7);
        let adm = is_admissible_c6(&a_star);
        assert!(adm.is_ok());
        assert!(adm.unwrap());

        let dist = connes_distance_c6(&a_star);
        assert!(dist.is_ok());
        assert_eq!(dist.unwrap(), 7);

        // 2. Symbolic verification: for ANY admissible observable, distance <= 7
        let a0: i64 = kani::any();
        let a1: i64 = kani::any();
        let a2: i64 = kani::any();

        kani::assume(a0 >= -50 && a0 <= 50);
        kani::assume(a1 >= -50 && a1 <= 50);
        kani::assume(a2 >= -50 && a2 <= 50);

        let obs = Observable3::new(a0, a1, a2);
        if let Ok(true) = is_admissible_c6(&obs) {
            let eval_dist = connes_distance_c6(&obs);
            assert!(eval_dist.is_ok());
            assert!(eval_dist.unwrap() <= 7);
        }
    }

    #[kani::proof]
    fn verify_c6_channel_isolation_soundness() {
        assert!(verify_c6_channel_isolation());
        let m_unlifted = MultiplicityVector::C3_UNLIFTED;
        let m_lifted = MultiplicityVector::C6_LIFTED;

        assert_eq!(m_unlifted.total_dimension(), 3);
        assert_eq!(m_lifted.total_dimension(), 6);
        assert_eq!(m_lifted.m2, 4);
    }
}
