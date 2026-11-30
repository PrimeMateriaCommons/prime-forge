//! Quantum Tunneling, Arithmetic Graph Hamiltonians, and Spectral Separation (ADR-0185..ADR-0187)
//!
//! Ground-truth implementation of:
//! - Representation invariance & observation map factorization: $H = F \circ \Phi_f$.
//! - Prime labeling $p = (2, 3, 5, 7, 11)$, product $M = 2310$, modulus $q = 13$.
//! - Shift control class $\ell_k^{(s)} = p_k + sM$ preserving all pairwise differences.
//! - Degree-weighted potential $W = \sum \operatorname{deg}(k) V_k$.
//! - Exact trace moment formulas for triangle-free graphs:
//!   $\operatorname{tr}(H^3) = \sum V_k^3 + 3 J_0^2 W$.
//! - Verification of non-vanishing third-moment gaps $W_p - W_\ell \ne 0$.
//! - Open dense hyperplane complement separation $D_{\text{sep}}^{\text{ext}}$.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TunnelingError {
    IntegerOverflow,
    ModulusZero,
    InvalidSiteIndex { site: usize },
}

/// 5-site prime labels: $p = (2, 3, 5, 7, 11)$.
pub const PRIME_LABELS: [u64; 5] = [2, 3, 5, 7, 11];

/// Prime product $M = 2 \cdot 3 \cdot 5 \cdot 7 \cdot 11 = 2310$.
pub const PRIME_PRODUCT_M: u64 = 2310;

/// Coupling prime modulus: $q = 13$.
pub const COUPLING_MODULUS_Q: u64 = 13;

/// Canonical background potential: $V = (2, 4, 8, 16, 32)$ ($V_k = 2^{k+1}$).
pub const CANONICAL_POTENTIAL: [i64; 5] = [2, 4, 8, 16, 32];

/// Compute shift control labels for parameter $s$: $\ell_k^{(s)} = p_k + s \cdot M$.
pub fn shift_control_labels(s: u64) -> Result<[u64; 5], TunnelingError> {
    let mut labels = [0u64; 5];
    let sm = s.checked_mul(PRIME_PRODUCT_M).ok_or(TunnelingError::IntegerOverflow)?;
    for i in 0..5 {
        labels[i] = PRIME_LABELS[i].checked_add(sm).ok_or(TunnelingError::IntegerOverflow)?;
    }
    Ok(labels)
}

/// Verify that shift control $\ell^{(s)}$ identically preserves all pairwise differences $p_j - p_i$.
pub fn verify_difference_preservation(s: u64) -> Result<bool, TunnelingError> {
    let ctrl = shift_control_labels(s)?;
    for i in 0..5 {
        for j in i..5 {
            let orig_diff = PRIME_LABELS[j] - PRIME_LABELS[i];
            let ctrl_diff = ctrl[j] - ctrl[i];
            if orig_diff != ctrl_diff {
                return Ok(false);
            }
        }
    }
    Ok(true)
}

/// Build adjacency matrix under modular sum rule: $A_{ij} = 1 \iff (i \ne j) \land (\lambda_i + \lambda_j \equiv 0 \pmod q)$.
pub fn modular_sum_adjacency(labels: &[u64; 5], q: u64) -> Result<[[bool; 5]; 5], TunnelingError> {
    if q == 0 {
        return Err(TunnelingError::ModulusZero);
    }
    let mut adj = [[false; 5]; 5];
    for i in 0..5 {
        for j in 0..5 {
            if i != j {
                let sum = labels[i].checked_add(labels[j]).ok_or(TunnelingError::IntegerOverflow)?;
                adj[i][j] = (sum % q) == 0;
            }
        }
    }
    Ok(adj)
}

/// Count undirected edges in a symmetric adjacency matrix.
pub fn edge_count(adj: &[[bool; 5]; 5]) -> usize {
    let mut count = 0;
    for i in 0..5 {
        for j in (i + 1)..5 {
            if adj[i][j] {
                count += 1;
            }
        }
    }
    count
}

/// Count 3-cycles (triangles) in a symmetric adjacency matrix.
pub fn triangle_count(adj: &[[bool; 5]; 5]) -> usize {
    let mut count = 0;
    for i in 0..5 {
        for j in (i + 1)..5 {
            if adj[i][j] {
                for k in (j + 1)..5 {
                    if adj[j][k] && adj[i][k] {
                        count += 1;
                    }
                }
            }
        }
    }
    count
}

/// Degree vector of the 5-site graph.
pub fn degree_vector(adj: &[[bool; 5]; 5]) -> [i64; 5] {
    let mut deg = [0i64; 5];
    for i in 0..5 {
        let mut d = 0;
        for j in 0..5 {
            if adj[i][j] {
                d += 1;
            }
        }
        deg[i] = d;
    }
    deg
}

/// Degree-weighted potential: $W(A, V) = \sum_{k=0}^4 \operatorname{deg}(k) V_k$.
pub fn degree_weighted_potential(adj: &[[bool; 5]; 5], potential: &[i64; 5]) -> Result<i64, TunnelingError> {
    let deg = degree_vector(adj);
    let mut sum: i64 = 0;
    for i in 0..5 {
        let term = deg[i].checked_mul(potential[i]).ok_or(TunnelingError::IntegerOverflow)?;
        sum = sum.checked_add(term).ok_or(TunnelingError::IntegerOverflow)?;
    }
    Ok(sum)
}

/// Trace moments of the Hamiltonian $H = D + J_0 A$:
/// $\operatorname{tr}(H) = \sum V_k$
/// $\operatorname{tr}(H^2) = \sum V_k^2 + 2 J_0^2 |E|$
/// $\operatorname{tr}(H^3) = \sum V_k^3 + 3 J_0^2 W + 6 J_0^3 T$.
pub fn compute_trace_moments(
    potential: &[i64; 5],
    adj: &[[bool; 5]; 5],
    j0: i64,
) -> Result<(i64, i64, i64), TunnelingError> {
    let edges = edge_count(adj) as i64;
    let triangles = triangle_count(adj) as i64;
    let w = degree_weighted_potential(adj, potential)?;

    let mut tr1: i64 = 0;
    let mut sum_v2: i64 = 0;
    let mut sum_v3: i64 = 0;

    for &v in potential {
        tr1 = tr1.checked_add(v).ok_or(TunnelingError::IntegerOverflow)?;
        let v2 = v.checked_mul(v).ok_or(TunnelingError::IntegerOverflow)?;
        let v3 = v2.checked_mul(v).ok_or(TunnelingError::IntegerOverflow)?;
        sum_v2 = sum_v2.checked_add(v2).ok_or(TunnelingError::IntegerOverflow)?;
        sum_v3 = sum_v3.checked_add(v3).ok_or(TunnelingError::IntegerOverflow)?;
    }

    let j0_2 = j0.checked_mul(j0).ok_or(TunnelingError::IntegerOverflow)?;
    let j0_3 = j0_2.checked_mul(j0).ok_or(TunnelingError::IntegerOverflow)?;

    let tr2_hopping = 2i64
        .checked_mul(j0_2)
        .ok_or(TunnelingError::IntegerOverflow)?
        .checked_mul(edges)
        .ok_or(TunnelingError::IntegerOverflow)?;
    let tr2 = sum_v2.checked_add(tr2_hopping).ok_or(TunnelingError::IntegerOverflow)?;

    let tr3_hopping = 3i64
        .checked_mul(j0_2)
        .ok_or(TunnelingError::IntegerOverflow)?
        .checked_mul(w)
        .ok_or(TunnelingError::IntegerOverflow)?;
    let tr3_triangles = 6i64
        .checked_mul(j0_3)
        .ok_or(TunnelingError::IntegerOverflow)?
        .checked_mul(triangles)
        .ok_or(TunnelingError::IntegerOverflow)?;

    let tr3 = sum_v3
        .checked_add(tr3_hopping)
        .ok_or(TunnelingError::IntegerOverflow)?
        .checked_add(tr3_triangles)
        .ok_or(TunnelingError::IntegerOverflow)?;

    Ok((tr1, tr2, tr3))
}

/// Compute degree-weighted potential gap: $\Delta W(s) = W_p - W_{\ell^{(s)}}$.
pub fn weight_gap(s: u64, potential: &[i64; 5]) -> Result<i64, TunnelingError> {
    let prime_adj = modular_sum_adjacency(&PRIME_LABELS, COUPLING_MODULUS_Q)?;
    let ctrl_labels = shift_control_labels(s)?;
    let ctrl_adj = modular_sum_adjacency(&ctrl_labels, COUPLING_MODULUS_Q)?;

    let wp = degree_weighted_potential(&prime_adj, potential)?;
    let w_ctrl = degree_weighted_potential(&ctrl_adj, potential)?;

    wp.checked_sub(w_ctrl).ok_or(TunnelingError::IntegerOverflow)
}

/// Third trace moment gap: $\Delta \operatorname{tr}(H^3) = 3 J_0^2 (W_p - W_{\ell^{(s)}})$.
pub fn trace3_gap(s: u64, potential: &[i64; 5], j0: i64) -> Result<i64, TunnelingError> {
    let dw = weight_gap(s, potential)?;
    let j0_2 = j0.checked_mul(j0).ok_or(TunnelingError::IntegerOverflow)?;
    3i64.checked_mul(j0_2)
        .ok_or(TunnelingError::IntegerOverflow)?
        .checked_mul(dw)
        .ok_or(TunnelingError::IntegerOverflow)
}

/// Check if a potential $V$ resides in the open separation set $D_{\text{sep}}^{\text{ext}}$
/// (i.e. avoids all 12 collision hyperplanes $W_p = W_{\ell^{(s)}}$).
pub fn is_in_separation_set(potential: &[i64; 5]) -> Result<bool, TunnelingError> {
    for s in 1..=12 {
        let gap = weight_gap(s, potential)?;
        if gap == 0 {
            return Ok(false);
        }
    }
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_difference_preservation() {
        for s in 1..=12 {
            assert!(
                verify_difference_preservation(s).unwrap(),
                "Shift control {} must preserve all pairwise differences",
                s
            );
        }
    }

    #[test]
    fn test_prime_graph_unique_edge() {
        let adj = modular_sum_adjacency(&PRIME_LABELS, COUPLING_MODULUS_Q).unwrap();
        assert_eq!(edge_count(&adj), 1);
        assert!(adj[0][4], "Edge (0, 4) must exist (2 + 11 = 13)");
        assert!(adj[4][0]);
    }

    #[test]
    fn test_triangle_free_family() {
        let prime_adj = modular_sum_adjacency(&PRIME_LABELS, COUPLING_MODULUS_Q).unwrap();
        assert_eq!(triangle_count(&prime_adj), 0);

        for s in 1..=12 {
            let ctrl = shift_control_labels(s).unwrap();
            let adj = modular_sum_adjacency(&ctrl, COUPLING_MODULUS_Q).unwrap();
            assert_eq!(
                triangle_count(&adj),
                0,
                "Control {} graph must be triangle-free",
                s
            );
        }
    }

    #[test]
    fn test_canonical_potential_gaps() {
        let expected_gaps = [
            (1, 22),
            (2, -6),
            (3, 34),
            (4, 34),
            (5, -2),
            (6, 16),
            (7, 34),
            (8, 10),
            (9, 24),
            (10, 34),
            (11, 14),
            (12, -20),
        ];

        for (s, expected) in expected_gaps {
            let gap = weight_gap(s, &CANONICAL_POTENTIAL).unwrap();
            assert_eq!(gap, expected, "Mismatch at control s={}", s);
            assert_ne!(gap, 0, "Gap must be non-zero at s={}", s);
        }
    }

    #[test]
    fn test_spectral_third_moment_separation() {
        for s in 1..=12 {
            for j0 in [-3, -1, 1, 2, 5] {
                let gap3 = trace3_gap(s, &CANONICAL_POTENTIAL, j0).unwrap();
                assert_ne!(
                    gap3, 0,
                    "Third trace moment gap must be non-zero for s={}, j0={}",
                    s, j0
                );
            }
        }
    }

    #[test]
    fn test_hyperplane_separation_check() {
        assert!(
            is_in_separation_set(&CANONICAL_POTENTIAL).unwrap(),
            "Canonical potential must reside in separation set"
        );

        // Linear potential V_k = k produces a collision at s=11:
        // V1 + V5 = 1 + 5 = 6. V2 + V4 = 2 + 4 = 6. Collision!
        let linear_v = [1, 2, 3, 4, 5];
        let sep_linear = is_in_separation_set(&linear_v).unwrap();
        assert!(!sep_linear, "Linear potential must collide on hyperplane");
    }
}
