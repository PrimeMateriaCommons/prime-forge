// rust/kani_harnesses/quiver_invariants_harness.rs
//
// Standalone Kani bounded model checking harness for Quiver transition invariants
// as specified in ADR-0177.

pub use kani_harnesses::quiver::{
    propagate_state, QuiverArrow, QuiverError, QuiverVertexState,
};

#[cfg(kani)]
#[kani::proof]
pub fn verify_quiver_transition_invariants() {
    let source_id: u32 = kani::any();
    let target_id: u32 = kani::any();

    let potential: i64 = kani::any();
    kani::assume(potential >= -1000 && potential <= 1000);

    let capacity_bound: i64 = kani::any();
    kani::assume(capacity_bound >= 1 && capacity_bound <= 5000);

    let weight: i32 = kani::any();
    kani::assume(weight >= -5 && weight <= 5);

    let source = QuiverVertexState {
        node_id: source_id,
        potential,
        capacity_bound,
    };

    let arrow = QuiverArrow {
        source_id,
        target_id,
        weight,
    };

    match propagate_state(&source, &arrow) {
        Ok(result_potential) => {
            // Invariant 1: Resulting state magnitude must not exceed capacity bound
            assert!(result_potential.abs() <= source.capacity_bound);

            // Invariant 2: Zero potential maps to zero potential
            if source.potential == 0 {
                assert_eq!(result_potential, 0);
            }
        }
        Err(err) => {
            // Failure paths must strictly correspond to out-of-bound conditions or overflow
            let expected_overflow = source.potential.checked_mul(arrow.weight as i64).is_none();
            let product = source.potential.saturating_mul(arrow.weight as i64);
            let expected_bound_exceeded = product.saturating_abs() > source.capacity_bound;
            assert!(expected_overflow || expected_bound_exceeded || err == QuiverError::IntegerOverflow);
        }
    }
}
