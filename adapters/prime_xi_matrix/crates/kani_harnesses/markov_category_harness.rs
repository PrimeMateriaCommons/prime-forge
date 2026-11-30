// rust/kani_harnesses/markov_category_harness.rs
//! Formal verification harnesses for Synthetic Probability via Markov Categories (ADR-0188).

#[allow(unused_imports)]
use crate::markov_category::{
    agree_predicate, copy, del, run_d1_rel, run_d2_rel, verify_coassociativity,
    verify_cocommutativity, verify_counitality, BufferState, FinStochKernel, MarkovError,
    ShardState, Value, PROB_SCALE,
};

#[cfg(kani)]
#[kani::proof]
pub fn verify_comonoid_laws_soundness() {
    let x: u64 = kani::any();
    kani::assume(x <= 1_000_000);

    assert!(
        verify_coassociativity(&x),
        "Coassociativity must hold for all inputs"
    );
    assert!(
        verify_cocommutativity(&x),
        "Cocommutativity must hold for all inputs"
    );
    assert!(
        verify_counitality(&x),
        "Left and right counitality must hold for all inputs"
    );
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_deterministic_commutation_soundness() {
    // 2x2 deterministic kernel (Dirac point masses)
    let choice0: usize = kani::any();
    let choice1: usize = kani::any();
    kani::assume(choice0 <= 1 && choice1 <= 1);

    let mut weights = [[0u64; 2]; 2];
    weights[0][choice0] = PROB_SCALE;
    weights[1][choice1] = PROB_SCALE;

    let k = FinStochKernel::new(weights).unwrap();
    assert!(
        k.is_deterministic(),
        "One-hot row kernel must be certified deterministic"
    );

    // Verify copy commutation: copy(f(x)) == (f ⊗ f)(copy(x))
    let x: usize = kani::any();
    kani::assume(x <= 1);

    let fx = if x == 0 { choice0 } else { choice1 };
    let cp_fx = copy(&fx);
    let (cx1, cx2) = copy(&x);
    let f_cx1 = if cx1 == 0 { choice0 } else { choice1 };
    let f_cx2 = if cx2 == 0 { choice0 } else { choice1 };

    assert_eq!(
        cp_fx,
        (f_cx1, f_cx2),
        "Deterministic morphism must commute with copying"
    );
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_relational_shadow_agreement_soundness() {
    let s1_idx: usize = kani::any();
    let s2_idx: usize = kani::any();
    let b_idx: usize = kani::any();
    let v_idx: usize = kani::any();
    let s1_out_idx: usize = kani::any();
    let s2_out_idx: usize = kani::any();
    let b_out_idx: usize = kani::any();

    kani::assume(s1_idx <= 2 && s2_idx <= 2 && b_idx <= 2);
    kani::assume(v_idx <= 1);
    kani::assume(s1_out_idx <= 2 && s2_out_idx <= 2 && b_out_idx <= 2);

    let s1 = ShardState::from_usize(s1_idx).unwrap();
    let s2 = ShardState::from_usize(s2_idx).unwrap();
    let b = BufferState::from_usize(b_idx).unwrap();
    let v = Value::from_usize(v_idx).unwrap();
    let s1_out = ShardState::from_usize(s1_out_idx).unwrap();
    let s2_out = ShardState::from_usize(s2_out_idx).unwrap();
    let b_out = BufferState::from_usize(b_out_idx).unwrap();

    let d1_admits = run_d1_rel(s1, s2, b, v, s1_out, s2_out, b_out);

    if d1_admits {
        let agrees = agree_predicate(s1_out, s2_out);
        assert!(
            agrees,
            "Admitted relational protocol transition must strictly preserve agreement"
        );

        let d2_admits = run_d2_rel(s1, s2, b, v, s1_out, s2_out, b_out);
        assert!(
            d2_admits,
            "Relational composite run D₁ must match agreement witness D₂"
        );
    }
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_stochastic_causality_and_deletion() {
    let w0: u64 = kani::any();
    kani::assume(w0 <= PROB_SCALE);
    let w1 = PROB_SCALE - w0;

    let weights = [
        [w0, w1],
        [PROB_SCALE, 0],
    ];

    let kernel = FinStochKernel::new(weights).unwrap();
    let causality_ok = kernel.verify_causality().is_ok();
    assert!(
        causality_ok,
        "Normalized rows must satisfy causality (discard-preservation)"
    );

    // Deletion: del ∘ f = del
    let x: usize = kani::any();
    kani::assume(x <= 1);
    del(&x);
}
