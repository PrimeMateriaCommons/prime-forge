// rust/kani_harnesses/src/tropical_geometry.rs
//! Tropical Geometry and Max-Plus Semiring Engine (ADR-0191).
//!
//! Provides exact integer arithmetic over the max-plus semiring (Z_max, max, +),
//! piecewise-linear (PWL) hypersurface detection for boundary-crossing predicates,
//! and contractive max-plus consensus for distributed shard coordination.

#![forbid(unsafe_code)]

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TropicalError {
    Overflow,
    EmptySet,
    DimensionMismatch,
}

impl core::fmt::Display for TropicalError {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        match self {
            TropicalError::Overflow => write!(f, "Integer overflow in tropical operation"),
            TropicalError::EmptySet => write!(f, "Cannot compute span or maximum on empty set"),
            TropicalError::DimensionMismatch => write!(f, "Dimension mismatch in tropical tensor"),
        }
    }
}

impl std::error::Error for TropicalError {}

/// Tropical addition: $a \oplus b = \max(a, b)$.
#[inline]
pub fn tropical_add(a: u64, b: u64) -> u64 {
    core::cmp::max(a, b)
}

/// Tropical multiplication: $a \odot b = a + b$.
/// Fails closed on integer overflow.
#[inline]
pub fn tropical_mul(a: u64, b: u64) -> Result<u64, TropicalError> {
    a.checked_add(b).ok_or(TropicalError::Overflow)
}

/// Tropical dot product: $\bigoplus_{i=0}^{N-1} (a_i \odot x_i) = \max_i (a_i + x_i)$.
pub fn tropical_dot<const N: usize>(a: &[u64; N], x: &[u64; N]) -> Result<u64, TropicalError> {
    if N == 0 {
        return Err(TropicalError::EmptySet);
    }
    let mut max_val = 0u64;
    for i in 0..N {
        let term = tropical_mul(a[i], x[i])?;
        if i == 0 || term > max_val {
            max_val = term;
        }
    }
    Ok(max_val)
}

/// Tropical hypersurface predicate for 2 terms:
/// Returns true if and only if $t_1 = t_2$.
#[inline]
pub fn is_hypersurface_2(t1: u64, t2: u64) -> bool {
    t1 == t2
}

/// Tropical hypersurface predicate for 3 terms:
/// Returns true if and only if the maximum among $\{t_1, t_2, t_3\}$ is attained at least twice.
pub fn is_hypersurface_3(t1: u64, t2: u64, t3: u64) -> bool {
    let max_val = core::cmp::max(t1, core::cmp::max(t2, t3));
    let mut count = 0usize;
    if t1 == max_val {
        count += 1;
    }
    if t2 == max_val {
        count += 1;
    }
    if t3 == max_val {
        count += 1;
    }
    count >= 2
}

/// Span seminorm (projective variation) of a shard state vector:
/// $\mu(x) = \max_i x_i - \min_i x_i$.
pub fn span_seminorm(x: &[u64]) -> Result<u64, TropicalError> {
    if x.is_empty() {
        return Err(TropicalError::EmptySet);
    }
    let mut min_val = x[0];
    let mut max_val = x[0];
    for &val in &x[1..] {
        if val < min_val {
            min_val = val;
        }
        if val > max_val {
            max_val = val;
        }
    }
    Ok(max_val - min_val)
}

/// Max-plus matrix-vector consensus step:
/// $x'_i = \bigoplus_{j=0}^{N-1} (A_{ij} \odot x_j) = \max_j (A_{ij} + x_j)$.
pub fn max_plus_consensus_step<const N: usize>(
    adj: &[[u64; N]; N],
    state: &[u64; N],
) -> Result<[u64; N], TropicalError> {
    if N == 0 {
        return Err(TropicalError::EmptySet);
    }
    let mut next_state = [0u64; N];
    for i in 0..N {
        let mut row_max = 0u64;
        for j in 0..N {
            let term = tropical_mul(adj[i][j], state[j])?;
            if j == 0 || term > row_max {
                row_max = term;
            }
        }
        next_state[i] = row_max;
    }
    Ok(next_state)
}

/// Shard transition / migration predicate:
/// Given active shard index and shard capacity scores, returns a candidate shard index
/// when a state trajectory encounters a tropical hypersurface (tie for the maximum).
pub fn shard_migration_predicate(active_shard: usize, shard_scores: &[u64]) -> Option<usize> {
    if shard_scores.is_empty() || active_shard >= shard_scores.len() {
        return None;
    }
    let mut max_score = shard_scores[0];
    let mut best_shard = 0usize;
    for (i, &score) in shard_scores.iter().enumerate() {
        if score > max_score {
            max_score = score;
            best_shard = i;
        }
    }
    if best_shard != active_shard && max_score == shard_scores[active_shard] {
        // Hypersurface boundary tie: trigger deterministic migration
        Some(best_shard)
    } else if best_shard != active_shard {
        Some(best_shard)
    } else {
        None
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    #[test]
    fn test_tropical_semiring_idempotence() {
        for a in [0u64, 1, 42, 100, 9999] {
            assert_eq!(tropical_add(a, a), a);
        }
    }

    #[test]
    fn test_tropical_semiring_distributivity() {
        let a = 5u64;
        let b = 8u64;
        let c = 3u64;
        // (a ⊕ b) ⊙ c = max(5, 8) + 3 = 11
        let lhs = tropical_mul(tropical_add(a, b), c).unwrap();
        // (a ⊙ c) ⊕ (b ⊙ c) = max(5 + 3, 8 + 3) = 11
        let rhs = tropical_add(
            tropical_mul(a, c).unwrap(),
            tropical_mul(b, c).unwrap(),
        );
        assert_eq!(lhs, rhs);
        assert_eq!(lhs, 11);
    }

    #[test]
    fn test_hypersurface_tie_detection() {
        // (15, 15, 10) ties for max at 15 -> true
        assert!(is_hypersurface_3(15, 15, 10));
        assert!(is_hypersurface_3(10, 15, 15));
        assert!(is_hypersurface_3(15, 10, 15));
        assert!(is_hypersurface_3(15, 15, 15));

        // (20, 15, 10) has unique maximum 20 -> false
        assert!(!is_hypersurface_3(20, 15, 10));
        assert!(!is_hypersurface_3(10, 20, 15));
    }

    #[test]
    fn test_span_seminorm_zero_iff_consensus() {
        let consensus_state = [42u64, 42, 42];
        assert_eq!(span_seminorm(&consensus_state).unwrap(), 0);

        let divergent_state = [10u64, 42, 25];
        assert_eq!(span_seminorm(&divergent_state).unwrap(), 32);
    }

    #[test]
    fn test_max_plus_consensus_step_convergence() {
        // Idempotent averaging / gossip matrix
        let adj: [[u64; 3]; 3] = [
            [0, 0, 0],
            [0, 0, 0],
            [0, 0, 0],
        ];
        let state = [10u64, 30, 20];
        let init_span = span_seminorm(&state).unwrap();
        assert_eq!(init_span, 20);

        let next_state = max_plus_consensus_step(&adj, &state).unwrap();
        // All nodes receive max_j(0 + x_j) = 30
        assert_eq!(next_state, [30, 30, 30]);
        let next_span = span_seminorm(&next_state).unwrap();
        assert_eq!(next_span, 0);
        assert!(next_span <= init_span);
    }

    #[test]
    fn test_overflow_fails_closed() {
        assert_eq!(
            tropical_mul(u64::MAX, 1),
            Err(TropicalError::Overflow)
        );
    }
}
