// rust/kani_harnesses/verma_cap_harness.rs
//! Formal verification harnesses for Verma Modules, Weight Space Decompositions,
//! Non-Tautological Path Amplitudes, and Calibrated Dissipation Governance (ADR-0181..ADR-0183).

#[allow(unused_imports)]
use crate::verma_cap::{
    apply_word, propagate_verma_transition, CalibratedNodeState, CalibrationParams, LoweringOp,
    Monomial, RootDeficit, VermaError, Weight,
};

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(2)]
pub fn verify_weight_partial_ordering_transitivity() {
    let m1: i64 = kani::any();
    let m2: i64 = kani::any();
    let m3: i64 = kani::any();
    kani::assume(m1 >= 0 && m1 <= 10);
    kani::assume(m2 >= 0 && m2 <= 10);
    kani::assume(m3 >= 0 && m3 <= 10);
    let lambda = Weight::new(m1, m2, m3);

    let d1_n1: u32 = kani::any();
    let d1_n2: u32 = kani::any();
    kani::assume(d1_n1 <= 3);
    kani::assume(d1_n2 <= 3);
    let d1 = RootDeficit::new(d1_n1, d1_n2);

    let d2_n1: u32 = kani::any();
    let d2_n2: u32 = kani::any();
    kani::assume(d2_n1 <= 3);
    kani::assume(d2_n2 <= 3);
    let d2 = RootDeficit::new(d2_n1, d2_n2);

    if let (Ok(mu), Ok(_d_total)) = (lambda.apply_deficit(&d1), d1.add(&d2)) {
        if let Ok(nu) = mu.apply_deficit(&d2) {
            // By construction, mu <= lambda and nu <= mu
            assert!(mu.le(&lambda));
            assert!(nu.le(&mu));

            // Transitivity: nu <= lambda must hold
            assert!(nu.le(&lambda));
        }
    }
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(3)]
pub fn verify_path_amplitude_bounds_and_asymmetry() {
    let v_lambda = Monomial::highest_weight();

    // Word 1: [F1, F2] -> reaches mu1
    let word1 = [LoweringOp::F1, LoweringOp::F2];
    let (amp1, st1) = apply_word(&word1, &v_lambda).expect("word1 valid");

    // Word 2: [F1, F1] -> reaches mu2
    let word2 = [LoweringOp::F1, LoweringOp::F1];
    let (amp2, st2) = apply_word(&word2, &v_lambda).expect("word2 valid");

    // Invariant 1: Positive amplitude
    assert!(amp1 > 0);
    assert!(amp2 > 0);

    // Invariant 2: Submultiplicativity upper bound (max ||f_i|| = 3, height = 2 => bound = 9)
    assert!(amp1 <= 9);
    assert!(amp2 <= 9);

    // Invariant 3: Equal-height asymmetry (3 != 6)
    assert_ne!(amp1, amp2);

    // Invariant 4: Distinct target weights
    assert_ne!(st1.to_weight(), st2.to_weight());
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(2)]
pub fn verify_strictly_monotonic_energy_budget_depletion() {
    let lambda = Weight::new(3, 0, 0);
    let params = CalibrationParams::default(); // eps1 = 10, eps2 = 15

    let budget: u64 = kani::any();
    kani::assume(budget >= 15 && budget <= 500);

    let s0 = CalibratedNodeState::new(lambda, budget);

    let op_choice: bool = kani::any();
    let op = if op_choice { LoweringOp::F1 } else { LoweringOp::F2 };

    let res = propagate_verma_transition(&s0, op, &lambda, &params);
    assert!(res.is_ok());

    let s1 = res.unwrap();

    // Strict monotonic depletion
    assert!(s1.energy_budget < s0.energy_budget);

    // Exact cost check
    let expected_cost = match op {
        LoweringOp::F1 => 10,
        LoweringOp::F2 => 15,
    };
    assert_eq!(s1.energy_budget, s0.energy_budget - expected_cost);

    // Capacity cap invariant preserved
    assert!(s1.weight.le(&lambda));
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(2)]
pub fn verify_overdraft_fails_closed() {
    let lambda = Weight::new(3, 0, 0);
    let params = CalibrationParams::default(); // eps1 = 10, eps2 = 15

    let budget: u64 = kani::any();
    kani::assume(budget < 10); // Less than minimum cost 10

    let s0 = CalibratedNodeState::new(lambda, budget);

    let res = propagate_verma_transition(&s0, LoweringOp::F1, &lambda, &params);
    assert_eq!(res, Err(VermaError::BudgetExhausted));
}
