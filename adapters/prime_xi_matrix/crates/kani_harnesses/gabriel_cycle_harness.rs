// rust/kani_harnesses/gabriel_cycle_harness.rs

#[allow(unused_imports)]
use crate::quiver_cycle::{
    evaluate_tits_quadratic_form, propagate_cyclic_path_contractive, ContractiveArrow,
    RationalAttenuation, RepresentationType,
};

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(5)]
pub fn verify_cyclic_quiver_contractivity() {
    let initial_potential: i64 = kani::any();
    kani::assume(initial_potential >= -500 && initial_potential <= 500);

    let capacity_bound: i64 = kani::any();
    kani::assume(capacity_bound >= 1 && capacity_bound <= 500);
    kani::assume(initial_potential.abs() <= capacity_bound);

    let num: i64 = kani::any();
    let den: i64 = kani::any();
    kani::assume(den >= 2 && den <= 20);
    kani::assume(num > -den && num < den);

    let attenuation = RationalAttenuation { num, den };

    // Construct a 2-cycle: Node 1 -> Node 2 -> Node 1
    let arrow_12 = ContractiveArrow {
        source_id: 1,
        target_id: 2,
        attenuation,
    };
    let arrow_21 = ContractiveArrow {
        source_id: 2,
        target_id: 1,
        attenuation,
    };

    let cycle_path = [arrow_12, arrow_21];
    let ideal_cutoff: usize = kani::any();
    kani::assume(ideal_cutoff <= 4);

    let res = propagate_cyclic_path_contractive(
        initial_potential,
        capacity_bound,
        ideal_cutoff,
        &cycle_path,
    );

    match res {
        Ok(final_potential) => {
            // Invariant 1: Resulting state never exceeds initial magnitude or capacity bound
            assert!(final_potential.abs() <= initial_potential.abs());
            assert!(final_potential.abs() <= capacity_bound);

            // Invariant 2: Paths exceeding the truncation ideal cutoff annihilate to zero
            if cycle_path.len() > ideal_cutoff {
                assert_eq!(final_potential, 0);
            }

            // Invariant 3: Strict decay for non-zero states inside active cutoff
            if initial_potential != 0 && cycle_path.len() <= ideal_cutoff {
                assert!(final_potential.abs() < initial_potential.abs());
            }
        }
        Err(e) => {
            // With valid contractive inputs and connected cycle, no error path is reachable
            panic!("Unexpected error on valid contractive cycle: {:?}", e);
        }
    }
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(5)]
pub fn verify_gabriel_dynkin_a3_positiveness() {
    let d0: i64 = kani::any();
    let d1: i64 = kani::any();
    let d2: i64 = kani::any();
    kani::assume(d0 >= -50 && d0 <= 50);
    kani::assume(d1 >= -50 && d1 <= 50);
    kani::assume(d2 >= -50 && d2 <= 50);

    let dims = [d0, d1, d2, 0];
    // Dynkin A3 quiver: 0 -> 1 -> 2
    let a3_edges = [(0usize, 1usize), (1usize, 2usize)];

    let result = evaluate_tits_quadratic_form(&dims, &a3_edges);

    // By Gabriel's Theorem, A3 is strictly positive-definite (FiniteDynkin) for all d
    assert_eq!(result, Ok(RepresentationType::FiniteDynkin));
}
