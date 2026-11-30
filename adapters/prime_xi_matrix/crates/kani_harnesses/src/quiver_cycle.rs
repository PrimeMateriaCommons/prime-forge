//! # Gabriel Tame Quiver and Cyclic Path Algebra Bounds (ADR-0178 GP2)
//!
//! Production implementation of quiver topology classification, path relation ideals,
//! and contractive cycle attenuation:
//! - Gabriel Tits quadratic form evaluation and classification (`evaluate_tits_quadratic_form`).
//! - Rational attenuation and contractive cycle propagation (`propagate_cyclic_path_contractive`).
//! - Quiver graph topology analysis and cycle detection (`QuiverGraph`).
//! - Nilpotent path relation evaluation with maximum hop limits (`propagate_bounded_path`).
//! - Cyclic contractivity enforcement using $1/\sqrt{\Phi}$ (786,151 PPM) fixed-point attenuation.
//! - Bounded model checking with Kani for cyclic contractivity and termination.

use crate::quiver::{propagate_state, QuiverArrow, QuiverError, QuiverVertexState};

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum RepresentationType {
    /// Dynkin ADE: Tits quadratic form q(d) > 0 for all non-zero dimension vectors
    FiniteDynkin,
    /// Euclidean ~A~D~E: Tits quadratic form q(d) == 0 (radical direction)
    TameEuclidean,
    /// Wild regime: q(d) < 0, rejected by governance gate
    WildDivergent,
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum PathAlgebraError {
    SourceTargetMismatch,
    ArithmeticOverflow,
    CapacityBoundExceeded,
    NonContractiveCycleRatio,
    WildQuiverTopologyRejected,
    ZeroRelationIdealTruncated,
}

impl std::fmt::Display for PathAlgebraError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::SourceTargetMismatch => write!(f, "Source-target mismatch in path composition"),
            Self::ArithmeticOverflow => write!(f, "Arithmetic overflow during path scaling"),
            Self::CapacityBoundExceeded => write!(f, "Capacity bound exceeded during propagation"),
            Self::NonContractiveCycleRatio => {
                write!(f, "Non-contractive cycle ratio (|num| >= den or den <= 0)")
            }
            Self::WildQuiverTopologyRejected => {
                write!(f, "Wild quiver topology rejected (Tits form q(d) < 0)")
            }
            Self::ZeroRelationIdealTruncated => write!(f, "Zero relation ideal truncated"),
        }
    }
}

impl std::error::Error for PathAlgebraError {}

/// Rational attenuation factor `num / den` without floating-point drift.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct RationalAttenuation {
    pub num: i64,
    pub den: i64,
}

impl RationalAttenuation {
    /// Verifies strict contractivity: `den > 0` and `|num| < den` (e.g., 1/sqrt(Phi) approx 786/1000).
    pub fn is_strictly_contractive(&self) -> bool {
        if self.den <= 0 || self.num == i64::MIN {
            return false;
        }
        self.num.abs() < self.den
    }
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct ContractiveArrow {
    pub source_id: u32,
    pub target_id: u32,
    pub attenuation: RationalAttenuation,
}

/// Evaluates the Gabriel Tits quadratic form for a 4-vertex bounded quiver shard:
/// q(d) = sum_{v} d_v^2 - sum_{e=(u,v)} d_u * d_v
pub fn evaluate_tits_quadratic_form(
    dims: &[i64; 4],
    edges: &[(usize, usize)],
) -> Result<RepresentationType, PathAlgebraError> {
    let mut vertex_sum: i64 = 0;
    let mut all_zero = true;

    for &d in dims.iter() {
        if d != 0 {
            all_zero = false;
        }
        let sq = d.checked_mul(d).ok_or(PathAlgebraError::ArithmeticOverflow)?;
        vertex_sum = vertex_sum
            .checked_add(sq)
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;
    }

    if all_zero {
        return Ok(RepresentationType::FiniteDynkin);
    }

    let mut edge_sum: i64 = 0;
    for &(u, v) in edges.iter() {
        if u >= 4 || v >= 4 {
            return Err(PathAlgebraError::SourceTargetMismatch);
        }
        let prod = dims[u]
            .checked_mul(dims[v])
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;
        edge_sum = edge_sum
            .checked_add(prod)
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;
    }

    let q_val = vertex_sum
        .checked_sub(edge_sum)
        .ok_or(PathAlgebraError::ArithmeticOverflow)?;

    if q_val > 0 {
        Ok(RepresentationType::FiniteDynkin)
    } else if q_val == 0 {
        Ok(RepresentationType::TameEuclidean)
    } else {
        Err(PathAlgebraError::WildQuiverTopologyRejected)
    }
}

/// Propagates state across a potentially cyclic path of arrows with:
/// 1. Strict rational contractivity per hop (`|num| < den`)
/// 2. Nilpotent truncation ideal cutoff (`path.len() > ideal_cutoff => 0`)
/// 3. Lambda_m capacity bound enforcement at every intermediate vertex
pub fn propagate_cyclic_path_contractive(
    initial_potential: i64,
    capacity_bound: i64,
    ideal_cutoff: usize,
    path: &[ContractiveArrow],
) -> Result<i64, PathAlgebraError> {
    if capacity_bound <= 0 || initial_potential == i64::MIN {
        return Err(PathAlgebraError::CapacityBoundExceeded);
    }
    if initial_potential.abs() > capacity_bound {
        return Err(PathAlgebraError::CapacityBoundExceeded);
    }

    // Zero-relation truncation ideal I^k = 0: paths beyond cutoff annihilate cleanly to 0
    if path.len() > ideal_cutoff {
        return Ok(0);
    }

    let mut current = initial_potential;

    for idx in 0..path.len() {
        let arrow = &path[idx];

        // Verify path composability
        if idx > 0 && path[idx - 1].target_id != arrow.source_id {
            return Err(PathAlgebraError::SourceTargetMismatch);
        }

        // Enforce strict contractivity on every transition
        if !arrow.attenuation.is_strictly_contractive() {
            return Err(PathAlgebraError::NonContractiveCycleRatio);
        }

        // Compute rational contraction: (current * num) / den
        let scaled = current
            .checked_mul(arrow.attenuation.num)
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;
        current = scaled
            .checked_div(arrow.attenuation.den)
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;

        if current == i64::MIN || current.abs() > capacity_bound {
            return Err(PathAlgebraError::CapacityBoundExceeded);
        }
    }

    Ok(current)
}

/// Canonical PPM scaling base (1,000,000 = 1.0).
pub const SCALE: i64 = 1_000_000;

/// Attenuation factor $1/\sqrt{\Phi} \approx 0.7861513...$ in parts-per-million (PPM).
/// Guarantees strict contractivity across Euclidean/affine $\tilde{A}_n$ quiver cycles.
pub const GOLDEN_INVERSE_SQRT_PPM: i64 = 786_151;

/// Default maximum hop limit for path traversal before nilpotence relations engage.
pub const DEFAULT_MAX_HOPS: usize = 16;

/// Strongly-typed error conditions for quiver cyclic path bounds and topology analysis.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum QuiverCycleError {
    /// Underlying arrow transition failure (source mismatch, overflow, capacity breach).
    Base(QuiverError),
    /// Path length exceeded the maximum admissible hop bound (nilpotent relation).
    HopLimitExceeded { max_hops: usize, actual_hops: usize },
    /// Directed cycle detected in quiver traversal without an admissible contractive attenuation factor.
    UnattenuatedCycleDetected { cycle_node: u32 },
    /// Invalid attenuation factor (must be strictly in range 0 < ppm < SCALE).
    InvalidAttenuation { ppm: i64 },
}

impl From<QuiverError> for QuiverCycleError {
    fn from(err: QuiverError) -> Self {
        Self::Base(err)
    }
}

impl std::fmt::Display for QuiverCycleError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Base(e) => write!(f, "Quiver base error: {e}"),
            Self::HopLimitExceeded { max_hops, actual_hops } => {
                write!(f, "Hop limit exceeded: actual {actual_hops} > max {max_hops}")
            }
            Self::UnattenuatedCycleDetected { cycle_node } => {
                write!(f, "Unattenuated cycle detected at node {cycle_node}")
            }
            Self::InvalidAttenuation { ppm } => {
                write!(f, "Invalid attenuation factor {ppm} PPM (must be 0 < ppm < {SCALE})")
            }
        }
    }
}

impl std::error::Error for QuiverCycleError {}

/// Directed quiver graph representation for topology classification.
#[derive(Clone, Debug)]
pub struct QuiverGraph {
    pub node_count: usize,
    pub arrows: Vec<QuiverArrow>,
}

impl QuiverGraph {
    /// Constructs a new QuiverGraph.
    pub fn new(node_count: usize, arrows: Vec<QuiverArrow>) -> Self {
        Self { node_count, arrows }
    }

    /// Checks if the quiver graph is acyclic (finite ADE Dynkin type) using Kahn's algorithm.
    pub fn is_acyclic(&self) -> bool {
        let mut in_degree = vec![0usize; self.node_count];
        let mut adj = vec![Vec::new(); self.node_count];

        for arrow in &self.arrows {
            let u = arrow.source_id as usize;
            let v = arrow.target_id as usize;
            if u < self.node_count && v < self.node_count {
                adj[u].push(v);
                in_degree[v] += 1;
            }
        }

        let mut queue = Vec::new();
        for (i, &deg) in in_degree.iter().enumerate() {
            if deg == 0 {
                queue.push(i);
            }
        }

        let mut visited_count = 0;
        while let Some(u) = queue.pop() {
            visited_count += 1;
            for &v in &adj[u] {
                in_degree[v] -= 1;
                if in_degree[v] == 0 {
                    queue.push(v);
                }
            }
        }

        visited_count == self.node_count
    }
}

/// Attenuates an integer potential by a contractive factor `ppm / SCALE`.
pub fn apply_cycle_attenuation(potential: i64, ppm: i64) -> Result<i64, QuiverCycleError> {
    if ppm <= 0 || ppm >= SCALE {
        return Err(QuiverCycleError::InvalidAttenuation { ppm });
    }

    let scaled = match potential.checked_mul(ppm) {
        Some(val) => val,
        None => return Err(QuiverCycleError::Base(QuiverError::IntegerOverflow)),
    };

    Ok(scaled / SCALE)
}

/// Executes a bounded path traversal across a sequence of quiver arrows.
/// - Enforces maximum hop bound `max_hops` (nilpotence relation ideal).
/// - Detects arrow cycles (`node_id` re-visitation).
/// - Enforces contractive cycle attenuation (`attenuation_ppm`) whenever a cycle is traversed.
pub fn propagate_bounded_path(
    initial: &QuiverVertexState,
    path: &[QuiverArrow],
    max_hops: usize,
    attenuation_ppm: Option<i64>,
) -> Result<QuiverVertexState, QuiverCycleError> {
    if path.is_empty() {
        return Err(QuiverCycleError::Base(QuiverError::EmptyPath));
    }

    if path.len() > max_hops {
        return Err(QuiverCycleError::HopLimitExceeded {
            max_hops,
            actual_hops: path.len(),
        });
    }

    let mut current_state = *initial;
    let mut visited_nodes = Vec::with_capacity(path.len() + 1);
    visited_nodes.push(current_state.node_id);

    for (step, arrow) in path.iter().enumerate() {
        if current_state.node_id != arrow.source_id {
            return Err(QuiverCycleError::Base(QuiverError::DisconnectedPath {
                step,
                expected_node: current_state.node_id,
                actual_node: arrow.source_id,
            }));
        }

        let mut next_potential = propagate_state(&current_state, arrow)?;

        // Cycle detection: check if target node has already been visited in this path
        if visited_nodes.contains(&arrow.target_id) {
            match attenuation_ppm {
                Some(ppm) => {
                    next_potential = apply_cycle_attenuation(next_potential, ppm)?;
                }
                None => {
                    return Err(QuiverCycleError::UnattenuatedCycleDetected {
                        cycle_node: arrow.target_id,
                    });
                }
            }
        }

        visited_nodes.push(arrow.target_id);
        current_state = QuiverVertexState {
            node_id: arrow.target_id,
            potential: next_potential,
            capacity_bound: current_state.capacity_bound,
        };
    }

    Ok(current_state)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_acyclic_topology_detection() {
        // Dynkin A_3 quiver: 0 -> 1 -> 2
        let arrows = vec![
            QuiverArrow { source_id: 0, target_id: 1, weight: 1 },
            QuiverArrow { source_id: 1, target_id: 2, weight: 1 },
        ];
        let graph = QuiverGraph::new(3, arrows);
        assert!(graph.is_acyclic());
    }

    #[test]
    fn test_cyclic_topology_detection() {
        // Affine \tilde{A}_2 quiver cycle: 0 -> 1 -> 2 -> 0
        let arrows = vec![
            QuiverArrow { source_id: 0, target_id: 1, weight: 1 },
            QuiverArrow { source_id: 1, target_id: 2, weight: 1 },
            QuiverArrow { source_id: 2, target_id: 0, weight: 1 },
        ];
        let graph = QuiverGraph::new(3, arrows);
        assert!(!graph.is_acyclic());
    }

    #[test]
    fn test_hop_limit_enforcement() {
        let initial = QuiverVertexState {
            node_id: 0,
            potential: 10,
            capacity_bound: 1000,
        };
        let arrows = vec![
            QuiverArrow { source_id: 0, target_id: 1, weight: 1 },
            QuiverArrow { source_id: 1, target_id: 2, weight: 1 },
            QuiverArrow { source_id: 2, target_id: 3, weight: 1 },
        ];

        // Max hops = 2, actual hops = 3 -> must fail
        let err = propagate_bounded_path(&initial, &arrows, 2, None).expect_err("Must exceed hop limit");
        assert_eq!(
            err,
            QuiverCycleError::HopLimitExceeded {
                max_hops: 2,
                actual_hops: 3
            }
        );
    }

    #[test]
    fn test_unattenuated_cycle_rejected() {
        let initial = QuiverVertexState {
            node_id: 0,
            potential: 50,
            capacity_bound: 1000,
        };
        // Cycle 0 -> 1 -> 0
        let arrows = vec![
            QuiverArrow { source_id: 0, target_id: 1, weight: 2 },
            QuiverArrow { source_id: 1, target_id: 0, weight: 2 },
        ];

        let err = propagate_bounded_path(&initial, &arrows, 10, None)
            .expect_err("Unattenuated cycle must fail");
        assert_eq!(
            err,
            QuiverCycleError::UnattenuatedCycleDetected { cycle_node: 0 }
        );
    }

    #[test]
    fn test_contractive_cycle_attenuation() {
        let initial = QuiverVertexState {
            node_id: 0,
            potential: 100,
            capacity_bound: 1000,
        };
        // Cycle 0 -> 1 -> 0 with weight 1 on each arrow
        let arrows = vec![
            QuiverArrow { source_id: 0, target_id: 1, weight: 1 },
            QuiverArrow { source_id: 1, target_id: 0, weight: 1 },
        ];

        // Attenuation factor: 1/sqrt(Phi) = 786,151 PPM
        let final_state = propagate_bounded_path(
            &initial,
            &arrows,
            10,
            Some(GOLDEN_INVERSE_SQRT_PPM),
        ).expect("Attenuated cycle must succeed");

        // Potential: 100 * 1 = 100; next: 100 * 1 = 100; attenuated: (100 * 786151) / 1000000 = 78
        assert_eq!(final_state.potential, 78);
        assert!(final_state.potential < initial.potential);
    }

    #[test]
    fn test_multi_cycle_decay() {
        let initial = QuiverVertexState {
            node_id: 0,
            potential: 1000,
            capacity_bound: 5000,
        };
        // Two cycles: 0 -> 1 -> 0 -> 1 -> 0
        let arrows = vec![
            QuiverArrow { source_id: 0, target_id: 1, weight: 1 },
            QuiverArrow { source_id: 1, target_id: 0, weight: 1 },
            QuiverArrow { source_id: 0, target_id: 1, weight: 1 },
            QuiverArrow { source_id: 1, target_id: 0, weight: 1 },
        ];

        // Half attenuation: 500,000 PPM (0.5)
        let final_state = propagate_bounded_path(
            &initial,
            &arrows,
            10,
            Some(500_000),
        ).expect("Multi-cycle must succeed");

        // 1000 -> cycle 1: 500 -> cycle 2: 250 -> cycle 3: 125
        assert_eq!(final_state.potential, 125);
    }

    #[test]
    fn test_tits_form_dynkin_a3() {
        let dims = [1, 1, 1, 0];
        let edges = [(0, 1), (1, 2)];
        let res = evaluate_tits_quadratic_form(&dims, &edges).expect("A3 should evaluate");
        assert_eq!(res, RepresentationType::FiniteDynkin);
    }

    #[test]
    fn test_tits_form_tame_euclidean() {
        // Kronecker quiver / A~1: 2 vertices, 2 parallel edges (0, 1), (0, 1)
        // q(d) = d0^2 + d1^2 - 2*d0*d1 = (d0 - d1)^2
        // for d = [1, 1, 0, 0], q(d) = 1 + 1 - 2 = 0 (tame Euclidean radical)
        let dims = [1, 1, 0, 0];
        let edges = [(0, 1), (0, 1)];
        let res = evaluate_tits_quadratic_form(&dims, &edges).expect("Kronecker radical should evaluate");
        assert_eq!(res, RepresentationType::TameEuclidean);
    }

    #[test]
    fn test_tits_form_wild_rejected() {
        // Wild quiver: 2 vertices, 3 parallel edges
        // for d = [1, 1, 0, 0], q(d) = 1 + 1 - 3 = -1 < 0
        let dims = [1, 1, 0, 0];
        let edges = [(0, 1), (0, 1), (0, 1)];
        let err = evaluate_tits_quadratic_form(&dims, &edges).expect_err("Wild should be rejected");
        assert_eq!(err, PathAlgebraError::WildQuiverTopologyRejected);
    }

    #[test]
    fn test_propagate_cyclic_contractive() {
        let att = RationalAttenuation { num: 786, den: 1000 };
        assert!(att.is_strictly_contractive());

        let arrows = [
            ContractiveArrow { source_id: 1, target_id: 2, attenuation: att },
            ContractiveArrow { source_id: 2, target_id: 1, attenuation: att },
        ];

        let res = propagate_cyclic_path_contractive(100, 1000, 4, &arrows)
            .expect("Valid contractive cycle");
        // hop 1: (100 * 786) / 1000 = 78
        // hop 2: (78 * 786) / 1000 = 61
        assert_eq!(res, 61);

        // Truncation cutoff: length 2 > cutoff 1 => 0
        let res_trunc = propagate_cyclic_path_contractive(100, 1000, 1, &arrows)
            .expect("Truncated path");
        assert_eq!(res_trunc, 0);

        // Disconnected path error
        let disconnected = [
            ContractiveArrow { source_id: 1, target_id: 2, attenuation: att },
            ContractiveArrow { source_id: 3, target_id: 1, attenuation: att },
        ];
        let err = propagate_cyclic_path_contractive(100, 1000, 4, &disconnected)
            .expect_err("Disconnected should fail");
        assert_eq!(err, PathAlgebraError::SourceTargetMismatch);

        // Non-contractive error
        let bad_att = RationalAttenuation { num: 1000, den: 1000 };
        let bad_arrow = [
            ContractiveArrow { source_id: 1, target_id: 2, attenuation: bad_att },
        ];
        let err = propagate_cyclic_path_contractive(100, 1000, 4, &bad_arrow)
            .expect_err("Non-contractive should fail");
        assert_eq!(err, PathAlgebraError::NonContractiveCycleRatio);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    #[kani::proof]
    pub fn verify_cyclic_attenuation_contractivity() {
        let potential: i64 = kani::any();
        kani::assume(potential >= -10000 && potential <= 10000);

        let ppm: i64 = GOLDEN_INVERSE_SQRT_PPM;

        let attenuated = apply_cycle_attenuation(potential, ppm).unwrap();

        // Invariant 1: Attenuation never increases state potential magnitude
        assert!(attenuated.abs() <= potential.abs());

        // Invariant 2: Zero potential maps strictly to zero
        if potential == 0 {
            assert_eq!(attenuated, 0);
        }

        // Invariant 3: For non-zero potential outside the integer truncation floor, strict decay
        if potential.abs() >= 10 {
            assert!(attenuated.abs() < potential.abs());
        }
    }

    #[kani::proof]
    pub fn verify_acyclic_path_termination() {
        let p0: i64 = kani::any();
        kani::assume(p0 >= -100 && p0 <= 100);

        let bound: i64 = 1000;

        let initial = QuiverVertexState {
            node_id: 0,
            potential: p0,
            capacity_bound: bound,
        };

        let arrows = [
            QuiverArrow { source_id: 0, target_id: 1, weight: 2 },
            QuiverArrow { source_id: 1, target_id: 2, weight: -2 },
        ];

        let result = propagate_bounded_path(&initial, &arrows, 5, None);
        if let Ok(state) = result {
            assert!(state.potential.abs() <= bound);
            assert_eq!(state.node_id, 2);
        }
    }
}
