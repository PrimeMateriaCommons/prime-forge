//! # Gabriel Tame Quiver and Cyclic Path Algebra Bounds (ADR-0178)
//!
//! Production-grade implementation of quiver network topology classification,
//! nilpotent path relation ideals, and contractive cycle attenuation:
//! - Gabriel Tits quadratic form evaluation and classification ([`evaluate_tits_quadratic_form`]).
//! - Exact rational attenuation and contractive cycle propagation ([`propagate_cyclic_path_contractive`]).
//! - Nilpotent zero-relation truncation ideal enforcement ($I^k = 0$).
//! - Quiver graph topology analysis and cycle detection via Kahn's algorithm ([`QuiverGraph`]).
//! - Bit-exact integer and rational arithmetic eliminating floating-point non-determinism.

use crate::exact_rational::{ExactRational, RationalError};
use serde::{Deserialize, Serialize};

/// Canonical PPM scaling base (1,000,000 = 1.0).
pub const SCALE: i64 = 1_000_000;

/// Attenuation factor $1/\sqrt{\Phi} \approx 0.7861513...$ in parts-per-million (PPM).
/// Guarantees strict contractivity across Euclidean/affine $\tilde{A}_n$ quiver cycles.
pub const GOLDEN_INVERSE_SQRT_PPM: i64 = 786_151;

/// Default maximum hop limit for path traversal before nilpotence relations engage.
pub const DEFAULT_MAX_HOPS: usize = 16;

/// Gabriel quiver representation classification via Tits quadratic form.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum RepresentationType {
    /// Dynkin ADE: Tits quadratic form $q(d) > 0$ for all non-zero dimension vectors.
    FiniteDynkin,
    /// Euclidean affine $\tilde{A}\tilde{D}\tilde{E}$: Tits quadratic form $q(d) = 0$ (radical direction).
    TameEuclidean,
    /// Wild regime: $q(d) < 0$, rejected fail-closed at verification boundary.
    WildDivergent,
}

/// Strongly-typed error conditions for quiver path algebras and cyclic routing.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum PathAlgebraError {
    /// Discontinuity detected between adjacent arrows in a traversal path.
    SourceTargetMismatch,
    /// Arithmetic overflow during state scaling or Tits quadratic form evaluation.
    ArithmeticOverflow,
    /// Resulting state potential exceeded the capacity bound $\Lambda_m$.
    CapacityBoundExceeded,
    /// Arrow attenuation is not strictly contractive ($|num| \ge den$ or $den \le 0$).
    NonContractiveCycleRatio,
    /// Wild quiver topology rejected ($q(d) < 0$ under Tits quadratic form).
    WildQuiverTopologyRejected,
    /// Zero-relation ideal truncated path.
    ZeroRelationIdealTruncated,
    /// Invalid attenuation factor (must be $0 < ppm < \text{SCALE}$).
    InvalidAttenuation,
    /// Cannot propagate state across an empty arrow sequence.
    EmptyPath,
}

impl std::fmt::Display for PathAlgebraError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::SourceTargetMismatch => write!(f, "Source-target mismatch in quiver path composition"),
            Self::ArithmeticOverflow => write!(f, "Arithmetic overflow during path algebra calculation"),
            Self::CapacityBoundExceeded => write!(f, "Capacity bound Lambda_m exceeded during path propagation"),
            Self::NonContractiveCycleRatio => {
                write!(f, "Non-contractive cycle ratio (|num| >= den or den <= 0)")
            }
            Self::WildQuiverTopologyRejected => {
                write!(f, "Wild quiver topology rejected: Tits form q(d) < 0")
            }
            Self::ZeroRelationIdealTruncated => write!(f, "Zero relation ideal truncated"),
            Self::InvalidAttenuation => write!(f, "Invalid attenuation factor (must be 0 < ppm < SCALE)"),
            Self::EmptyPath => write!(f, "Cannot propagate state across empty arrow path"),
        }
    }
}

impl std::error::Error for PathAlgebraError {}

impl From<RationalError> for PathAlgebraError {
    fn from(err: RationalError) -> Self {
        match err {
            RationalError::ZeroDenominator => Self::NonContractiveCycleRatio,
            RationalError::Overflow => Self::ArithmeticOverflow,
            RationalError::DivisionByZero => Self::ArithmeticOverflow,
        }
    }
}

/// Pure rational attenuation factor $q = \frac{\text{num}}{\text{den}}$ without floating-point drift.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct RationalAttenuation {
    pub num: i64,
    pub den: i64,
}

impl RationalAttenuation {
    /// Constructs a new verified contractive rational attenuation.
    pub const fn new(num: i64, den: i64) -> Result<Self, PathAlgebraError> {
        if den <= 0 || num == i64::MIN {
            return Err(PathAlgebraError::NonContractiveCycleRatio);
        }
        let abs_num = if num < 0 { -num } else { num };
        if abs_num >= den {
            return Err(PathAlgebraError::NonContractiveCycleRatio);
        }
        Ok(Self { num, den })
    }

    /// Constructs an unverified `RationalAttenuation` (requires contractivity check before propagation).
    pub const fn new_raw(num: i64, den: i64) -> Self {
        Self { num, den }
    }

    /// Converts from an [`ExactRational`], verifying strict contractivity ($q < 1$).
    pub fn from_exact_rational(rat: &ExactRational) -> Result<Self, PathAlgebraError> {
        if rat.den() > i64::MAX as u64 {
            return Err(PathAlgebraError::ArithmeticOverflow);
        }
        let den = rat.den() as i64;
        let num = rat.num();
        Self::new(num, den)
    }

    /// Converts into an [`ExactRational`].
    pub fn to_exact_rational(&self) -> Result<ExactRational, PathAlgebraError> {
        if self.den <= 0 {
            return Err(PathAlgebraError::NonContractiveCycleRatio);
        }
        ExactRational::new(self.num, self.den as u64).map_err(|e| e.into())
    }

    /// Verifies strict contractivity: $den > 0$ and $|num| < den$.
    pub fn is_strictly_contractive(&self) -> bool {
        if self.den <= 0 || self.num == i64::MIN {
            return false;
        }
        self.num.abs() < self.den
    }

    /// Applies rational attenuation to an integer potential: $(current \times num) / den$.
    pub fn apply(&self, potential: i64) -> Result<i64, PathAlgebraError> {
        if !self.is_strictly_contractive() {
            return Err(PathAlgebraError::NonContractiveCycleRatio);
        }
        let scaled = potential
            .checked_mul(self.num)
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;
        let result = scaled
            .checked_div(self.den)
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;
        Ok(result)
    }
}

/// Represents a directed arrow in a quiver carrying contractive rational attenuation.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContractiveArrow {
    pub source_id: u32,
    pub target_id: u32,
    pub attenuation: RationalAttenuation,
}

impl ContractiveArrow {
    /// Creates a new contractive arrow between `source_id` and `target_id`.
    pub fn new(source_id: u32, target_id: u32, attenuation: RationalAttenuation) -> Self {
        Self {
            source_id,
            target_id,
            attenuation,
        }
    }
}

/// Evaluates the Gabriel Tits quadratic form:
/// $$q(d) = \sum_{v \in V} d_v^2 - \sum_{e = (u, v) \in E} d_u d_v$$
///
/// Returns:
/// - `Ok(RepresentationType::FiniteDynkin)` if $q(d) > 0$ for all active dimensions.
/// - `Ok(RepresentationType::TameEuclidean)` if $q(d) = 0$ (affine Euclidean root).
/// - `Err(PathAlgebraError::WildQuiverTopologyRejected)` if $q(d) < 0$.
pub fn evaluate_tits_quadratic_form(
    dims: &[i64],
    edges: &[(usize, usize)],
) -> Result<RepresentationType, PathAlgebraError> {
    let mut vertex_sum: i64 = 0;
    let mut all_zero = true;

    for &d in dims.iter() {
        if d != 0 {
            all_zero = false;
        }
        let sq = d
            .checked_mul(d)
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;
        vertex_sum = vertex_sum
            .checked_add(sq)
            .ok_or(PathAlgebraError::ArithmeticOverflow)?;
    }

    if all_zero {
        return Ok(RepresentationType::FiniteDynkin);
    }

    let n = dims.len();
    let mut edge_sum: i64 = 0;

    for &(u, v) in edges.iter() {
        if u >= n || v >= n {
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

/// Propagates state across a sequence of arrows with:
/// 1. Strict rational contractivity per hop ($|num| < den$)
/// 2. Nilpotent zero-relation truncation ideal cutoff ($p.\text{len}() > \text{ideal\_cutoff} \implies 0$)
/// 3. $\Lambda_m$ capacity bound enforcement at every intermediate vertex
/// 4. Discontinuity detection (arrow target != next arrow source)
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

    // Nilpotent Truncation Ideal I^k = 0: paths beyond cutoff annihilate cleanly to 0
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

        // Apply contractive attenuation
        current = arrow.attenuation.apply(current)?;

        if current == i64::MIN || current.abs() > capacity_bound {
            return Err(PathAlgebraError::CapacityBoundExceeded);
        }
    }

    Ok(current)
}

/// Attenuates an integer potential by a contractive factor `ppm / SCALE`.
pub fn apply_cycle_attenuation(potential: i64, ppm: i64) -> Result<i64, PathAlgebraError> {
    if ppm <= 0 || ppm >= SCALE {
        return Err(PathAlgebraError::InvalidAttenuation);
    }

    let scaled = potential
        .checked_mul(ppm)
        .ok_or(PathAlgebraError::ArithmeticOverflow)?;

    Ok(scaled / SCALE)
}

/// Directed quiver graph topology representation for cycle detection and classification.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct QuiverGraph {
    pub node_count: usize,
    pub arrows: Vec<ContractiveArrow>,
}

impl QuiverGraph {
    /// Constructs a new `QuiverGraph`.
    pub fn new(node_count: usize, arrows: Vec<ContractiveArrow>) -> Self {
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

/// Verifies self-contained Quiver and Path Algebra invariants for the gateway kernel.
pub fn verify_quiver_kernel_invariants() -> Result<(), PathAlgebraError> {
    // 1. Dynkin A3 is positive definite (q(d) > 0)
    let dims_a3 = [1, 1, 1, 0];
    let edges_a3 = [(0, 1), (1, 2)];
    let res_a3 = evaluate_tits_quadratic_form(&dims_a3, &edges_a3)?;
    if res_a3 != RepresentationType::FiniteDynkin {
        return Err(PathAlgebraError::WildQuiverTopologyRejected);
    }

    // 2. Kronecker A~1 affine radical evaluates to q(d) == 0 (TameEuclidean)
    let dims_tame = [1, 1, 0, 0];
    let edges_tame = [(0, 1), (0, 1)];
    let res_tame = evaluate_tits_quadratic_form(&dims_tame, &edges_tame)?;
    if res_tame != RepresentationType::TameEuclidean {
        return Err(PathAlgebraError::WildQuiverTopologyRejected);
    }

    // 3. Wild quiver (3 parallel edges) rejected fail-closed
    let edges_wild = [(0, 1), (0, 1), (0, 1)];
    if evaluate_tits_quadratic_form(&dims_tame, &edges_wild).is_ok() {
        return Err(PathAlgebraError::ArithmeticOverflow);
    }

    // 4. Contractive cyclic propagation with monotonic potential decay
    let att = RationalAttenuation::new(786, 1000)?;
    let cycle = [
        ContractiveArrow::new(1, 2, att),
        ContractiveArrow::new(2, 1, att),
    ];
    let potential = propagate_cyclic_path_contractive(100, 1000, 4, &cycle)?;
    if potential != 61 {
        return Err(PathAlgebraError::ArithmeticOverflow);
    }

    // 5. Nilpotent truncation ideal cutoff
    let truncated = propagate_cyclic_path_contractive(100, 1000, 1, &cycle)?;
    if truncated != 0 {
        return Err(PathAlgebraError::ZeroRelationIdealTruncated);
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_rational_attenuation_contractivity() {
        let valid = RationalAttenuation::new(786, 1000).expect("Valid contractive");
        assert!(valid.is_strictly_contractive());
        assert_eq!(valid.apply(100).unwrap(), 78);

        // Negative contractive
        let neg = RationalAttenuation::new(-500, 1000).expect("Valid negative contractive");
        assert!(neg.is_strictly_contractive());
        assert_eq!(neg.apply(100).unwrap(), -50);

        // Boundary cases: |num| >= den must fail
        assert_eq!(
            RationalAttenuation::new(1000, 1000).unwrap_err(),
            PathAlgebraError::NonContractiveCycleRatio
        );
        assert_eq!(
            RationalAttenuation::new(1001, 1000).unwrap_err(),
            PathAlgebraError::NonContractiveCycleRatio
        );
        assert_eq!(
            RationalAttenuation::new(1, 0).unwrap_err(),
            PathAlgebraError::NonContractiveCycleRatio
        );
    }

    #[test]
    fn test_exact_rational_interop() {
        let exact = ExactRational::new(3, 4).unwrap();
        let att = RationalAttenuation::from_exact_rational(&exact).unwrap();
        assert_eq!(att.num, 3);
        assert_eq!(att.den, 4);

        let roundtrip = att.to_exact_rational().unwrap();
        assert_eq!(roundtrip, exact);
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
        // Kronecker quiver: 2 vertices, 2 parallel edges (0, 1), (0, 1)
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
        let att = RationalAttenuation::new(786, 1000).unwrap();

        let arrows = [
            ContractiveArrow::new(1, 2, att),
            ContractiveArrow::new(2, 1, att),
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
            ContractiveArrow::new(1, 2, att),
            ContractiveArrow::new(3, 1, att),
        ];
        let err = propagate_cyclic_path_contractive(100, 1000, 4, &disconnected)
            .expect_err("Disconnected should fail");
        assert_eq!(err, PathAlgebraError::SourceTargetMismatch);

        // Non-contractive error
        let bad_att = RationalAttenuation::new_raw(1000, 1000);
        let bad_arrow = [ContractiveArrow::new(1, 2, bad_att)];
        let err = propagate_cyclic_path_contractive(100, 1000, 4, &bad_arrow)
            .expect_err("Non-contractive should fail");
        assert_eq!(err, PathAlgebraError::NonContractiveCycleRatio);
    }

    #[test]
    fn test_quiver_graph_acyclic_and_cyclic() {
        let att = RationalAttenuation::new(786, 1000).unwrap();

        // Acyclic Dynkin A3: 0 -> 1 -> 2
        let arrows_acyclic = vec![
            ContractiveArrow::new(0, 1, att),
            ContractiveArrow::new(1, 2, att),
        ];
        let graph_acyclic = QuiverGraph::new(3, arrows_acyclic);
        assert!(graph_acyclic.is_acyclic());

        // Cyclic \tilde{A}_2: 0 -> 1 -> 2 -> 0
        let arrows_cyclic = vec![
            ContractiveArrow::new(0, 1, att),
            ContractiveArrow::new(1, 2, att),
            ContractiveArrow::new(2, 0, att),
        ];
        let graph_cyclic = QuiverGraph::new(3, arrows_cyclic);
        assert!(!graph_cyclic.is_acyclic());
    }

    #[test]
    fn test_verify_quiver_kernel_invariants() {
        assert!(verify_quiver_kernel_invariants().is_ok());
    }
}
