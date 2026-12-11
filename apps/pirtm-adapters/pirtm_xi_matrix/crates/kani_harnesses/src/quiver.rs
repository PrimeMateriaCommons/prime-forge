//! # Quiver Representation and Schur Isolation Runtime (ADR-0177 QR3)
//!
//! Production implementation of quiver state transition networks and Schur
//! orthogonal state channel isolation:
//! - Bounded linear state propagation across quiver arrows (`propagate_state`).
//! - Multi-hop arrow path evaluation preserving network invariants (`propagate_path`).
//! - Fail-closed overflow and capacity boundary verification.
//! - Schur's lemma orthogonal channel isolation validator (`verify_schur_channel_isolation`).
//! - Formal bounded model checking harnesses with Kani.

/// Represents a vertex state within a quiver transition network,
/// bounded by prime-indexed tensor capacity constraints ($\Lambda_m$).
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct QuiverVertexState {
    pub node_id: u32,
    pub potential: i64,
    pub capacity_bound: i64,
}

/// Represents a directed arrow (edge) carrying a linear transition operator
/// with scaling factor `weight`.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct QuiverArrow {
    pub source_id: u32,
    pub target_id: u32,
    pub weight: i32,
}

/// Strongly-typed error conditions for quiver state propagation and channel isolation.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum QuiverError {
    /// Arrow source ID does not match the current vertex state node ID.
    SourceMismatch { expected: u32, actual: u32 },
    /// Integer multiplication overflow occurred during state propagation.
    IntegerOverflow,
    /// Resulting state potential magnitude exceeded the capacity bound.
    CapacityExceeded { actual_abs: i64, capacity_bound: i64 },
    /// Non-zero intertwiner detected between orthogonal prime channels (Schur violation).
    OrthogonalChannelViolation { prime_source: u64, prime_target: u64 },
    /// An empty arrow sequence was supplied for path propagation.
    EmptyPath,
    /// Discontinuity detected between adjacent arrows in a traversal path.
    DisconnectedPath { step: usize, expected_node: u32, actual_node: u32 },
}

impl std::fmt::Display for QuiverError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::SourceMismatch { expected, actual } => {
                write!(f, "Source mismatch in quiver transition: expected {expected}, got {actual}")
            }
            Self::IntegerOverflow => {
                write!(f, "Integer overflow during state propagation")
            }
            Self::CapacityExceeded { actual_abs, capacity_bound } => {
                write!(
                    f,
                    "State propagation violated Lambda_m capacity boundary: |val|={actual_abs} > bound={capacity_bound}"
                )
            }
            Self::OrthogonalChannelViolation { prime_source, prime_target } => {
                write!(
                    f,
                    "Schur isolation violation: non-zero intertwiner between orthogonal primes {prime_source} and {prime_target}"
                )
            }
            Self::EmptyPath => {
                write!(f, "Cannot propagate state across empty arrow path")
            }
            Self::DisconnectedPath { step, expected_node, actual_node } => {
                write!(
                    f,
                    "Disconnected quiver path at step {step}: expected node {expected_node}, got {actual_node}"
                )
            }
        }
    }
}

impl std::error::Error for QuiverError {}

/// Executes a bounded state propagation step across a quiver arrow,
/// verifying that transition invariants and capacity bounds are preserved.
pub fn propagate_state(source: &QuiverVertexState, arrow: &QuiverArrow) -> Result<i64, QuiverError> {
    // 1. Enforce quiver source consistency
    if source.node_id != arrow.source_id {
        return Err(QuiverError::SourceMismatch {
            expected: arrow.source_id,
            actual: source.node_id,
        });
    }

    // 2. Compute linear transition map: target_potential = source.potential * weight
    // Guard against overflow
    let propagated = match source.potential.checked_mul(arrow.weight as i64) {
        Some(val) => val,
        None => return Err(QuiverError::IntegerOverflow),
    };

    // 3. Guard against absolute value overflow (i64::MIN.abs() panics in standard Rust)
    let propagated_abs = match propagated.checked_abs() {
        Some(val) => val,
        None => return Err(QuiverError::IntegerOverflow),
    };

    // 4. Verify capacity boundary invariant
    if propagated_abs > source.capacity_bound {
        return Err(QuiverError::CapacityExceeded {
            actual_abs: propagated_abs,
            capacity_bound: source.capacity_bound,
        });
    }

    Ok(propagated)
}

/// Executes a multi-hop path traversal across a connected sequence of quiver arrows.
/// Returns the final vertex state at the terminal arrow target.
pub fn propagate_path(
    initial: &QuiverVertexState,
    path: &[QuiverArrow],
) -> Result<QuiverVertexState, QuiverError> {
    if path.is_empty() {
        return Err(QuiverError::EmptyPath);
    }

    let mut current_state = *initial;

    for (step, arrow) in path.iter().enumerate() {
        if current_state.node_id != arrow.source_id {
            return Err(QuiverError::DisconnectedPath {
                step,
                expected_node: current_state.node_id,
                actual_node: arrow.source_id,
            });
        }

        let next_potential = propagate_state(&current_state, arrow)?;
        current_state = QuiverVertexState {
            node_id: arrow.target_id,
            potential: next_potential,
            capacity_bound: current_state.capacity_bound,
        };
    }

    Ok(current_state)
}

/// Schur's Lemma Orthogonal Channel Isolation Gate:
/// Asserts that any intertwining morphism between non-isomorphic prime-indexed channels
/// ($p \ne q$) must be identically zero.
pub fn verify_schur_channel_isolation(
    prime_source: u64,
    prime_target: u64,
    intertwiner_weight: i64,
) -> Result<(), QuiverError> {
    if prime_source != prime_target && intertwiner_weight != 0 {
        return Err(QuiverError::OrthogonalChannelViolation {
            prime_source,
            prime_target,
        });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_nominal_propagation() {
        let source = QuiverVertexState {
            node_id: 1,
            potential: 100,
            capacity_bound: 1000,
        };
        let arrow = QuiverArrow {
            source_id: 1,
            target_id: 2,
            weight: 3,
        };

        let result = propagate_state(&source, &arrow).expect("Nominal propagation should succeed");
        assert_eq!(result, 300);
    }

    #[test]
    fn test_zero_potential_maps_to_zero() {
        let source = QuiverVertexState {
            node_id: 42,
            potential: 0,
            capacity_bound: 500,
        };
        let arrow = QuiverArrow {
            source_id: 42,
            target_id: 43,
            weight: -4,
        };

        let result = propagate_state(&source, &arrow).expect("Zero potential should propagate");
        assert_eq!(result, 0);
    }

    #[test]
    fn test_source_mismatch_rejected() {
        let source = QuiverVertexState {
            node_id: 10,
            potential: 50,
            capacity_bound: 500,
        };
        let arrow = QuiverArrow {
            source_id: 20,
            target_id: 30,
            weight: 2,
        };

        let err = propagate_state(&source, &arrow).expect_err("Source mismatch must fail");
        assert_eq!(
            err,
            QuiverError::SourceMismatch {
                expected: 20,
                actual: 10
            }
        );
    }

    #[test]
    fn test_capacity_boundary_violation_rejected() {
        let source = QuiverVertexState {
            node_id: 1,
            potential: 600,
            capacity_bound: 1000,
        };
        let arrow = QuiverArrow {
            source_id: 1,
            target_id: 2,
            weight: 2,
        };

        let err = propagate_state(&source, &arrow).expect_err("Capacity breach must fail");
        assert_eq!(
            err,
            QuiverError::CapacityExceeded {
                actual_abs: 1200,
                capacity_bound: 1000
            }
        );
    }

    #[test]
    fn test_integer_overflow_fails_closed() {
        let source = QuiverVertexState {
            node_id: 1,
            potential: i64::MAX,
            capacity_bound: i64::MAX,
        };
        let arrow = QuiverArrow {
            source_id: 1,
            target_id: 2,
            weight: 2,
        };

        let err = propagate_state(&source, &arrow).expect_err("Integer overflow must fail");
        assert_eq!(err, QuiverError::IntegerOverflow);
    }

    #[test]
    fn test_multi_step_path_traversal() {
        let initial = QuiverVertexState {
            node_id: 1,
            potential: 10,
            capacity_bound: 1000,
        };
        let path = [
            QuiverArrow { source_id: 1, target_id: 2, weight: 3 },
            QuiverArrow { source_id: 2, target_id: 3, weight: -2 },
            QuiverArrow { source_id: 3, target_id: 4, weight: 4 },
        ];

        let final_state = propagate_path(&initial, &path).expect("Connected path must succeed");
        assert_eq!(final_state.node_id, 4);
        // 10 * 3 = 30; 30 * -2 = -60; -60 * 4 = -240
        assert_eq!(final_state.potential, -240);
        assert_eq!(final_state.capacity_bound, 1000);
    }

    #[test]
    fn test_disconnected_path_rejected() {
        let initial = QuiverVertexState {
            node_id: 1,
            potential: 10,
            capacity_bound: 1000,
        };
        let path = [
            QuiverArrow { source_id: 1, target_id: 2, weight: 2 },
            QuiverArrow { source_id: 5, target_id: 6, weight: 3 }, // Discontinuity!
        ];

        let err = propagate_path(&initial, &path).expect_err("Disconnected path must fail");
        assert_eq!(
            err,
            QuiverError::DisconnectedPath {
                step: 1,
                expected_node: 2,
                actual_node: 5,
            }
        );
    }

    #[test]
    fn test_schur_orthogonal_isolation() {
        // Same prime channel allows non-zero intertwiner
        assert!(verify_schur_channel_isolation(7, 7, 42).is_ok());

        // Distinct prime channels require zero intertwiner
        assert!(verify_schur_channel_isolation(2, 3, 0).is_ok());

        // Distinct prime channels reject non-zero intertwiner
        let err = verify_schur_channel_isolation(2, 3, 10)
            .expect_err("Non-zero intertwiner between orthogonal primes must fail");
        assert_eq!(
            err,
            QuiverError::OrthogonalChannelViolation {
                prime_source: 2,
                prime_target: 3,
            }
        );
    }
}

// Bounded Model Checking harnesses with Kani
#[cfg(kani)]
mod verification {
    use super::*;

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
                // Failure paths must strictly correspond to capacity breach or overflow
                let expected_overflow = source.potential.checked_mul(arrow.weight as i64).is_none();
                let product = source.potential.saturating_mul(arrow.weight as i64);
                let expected_bound_exceeded = product.saturating_abs() > source.capacity_bound;
                assert!(expected_overflow || expected_bound_exceeded || err == QuiverError::IntegerOverflow);
            }
        }
    }

    #[kani::proof]
    pub fn verify_schur_channel_isolation_harness() {
        let p: u64 = kani::any();
        let q: u64 = kani::any();
        let weight: i64 = kani::any();

        kani::assume(p >= 2 && p <= 100);
        kani::assume(q >= 2 && q <= 100);
        kani::assume(weight >= -100 && weight <= 100);

        let result = verify_schur_channel_isolation(p, q, weight);

        if p != q && weight != 0 {
            assert!(result.is_err());
            assert_eq!(
                result.unwrap_err(),
                QuiverError::OrthogonalChannelViolation {
                    prime_source: p,
                    prime_target: q,
                }
            );
        } else {
            assert!(result.is_ok());
        }
    }
}
