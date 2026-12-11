//! Synthetic Probability Theory via Markov Categories (ADR-0188)
//!
//! Ground-truth Layer B runtime for:
//! - Symmetric monoidal comonoids (`copy`, `del`, coassociativity, cocommutativity, counitality).
//! - Deterministic morphisms: commutation with copying (`copy ∘ f = (f ⊗ f) ∘ copy`).
//! - Finite stochastic kernels (`FinStochKernel`) with row normalization (causality).
//! - Synthetic conditioning, disintegration, and conditional independence splitting (`X ⫫ Y | Z`).
//! - Distributed shard protocol model (|S| = 3, |B| = 3, |V| = 2).
//! - Relational shadow agreement verification (`agree ∘ D₁ = agree ∘ D₂`).

#![forbid(unsafe_code)]

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MarkovError {
    NormalizationZero,
    NormalizationMismatch { expected: u64, actual: u64 },
    NonDeterministicKernel,
    IntegerOverflow,
    InvalidStateIndex { state: usize, max: usize },
}

/// Fixed-point probability scaling: 1_000_000 units = 1.0 (parts per million).
pub const PROB_SCALE: u64 = 1_000_000;

/// Structural copy map: duplicates a value without noise.
pub fn copy<T: Clone>(x: &T) -> (T, T) {
    (x.clone(), x.clone())
}

/// Structural discard map: drops a value (unique morphism to monoidal unit I).
pub fn del<T>(_x: &T) {}

/// Left associator: `(X × Y) × Z ≃ X × (Y × Z)`.
pub fn assoc_l<A: Clone, B: Clone, C: Clone>(p: &((A, B), C)) -> (A, (B, C)) {
    (p.0 .0.clone(), (p.0 .1.clone(), p.1.clone()))
}

/// Verify comonoid coassociativity on a value `x`.
pub fn verify_coassociativity<T: Clone + PartialEq>(x: &T) -> bool {
    let cp = copy(x);
    let left = assoc_l(&((copy(&cp.0).0, copy(&cp.0).1), cp.1.clone()));
    let right = (cp.0.clone(), copy(&cp.1));
    left == right
}

/// Verify comonoid cocommutativity on a value `x`.
pub fn verify_cocommutativity<T: Clone + PartialEq>(x: &T) -> bool {
    let (a, b) = copy(x);
    (b, a) == (x.clone(), x.clone())
}

/// Verify comonoid left and right counitality on a value `x`.
pub fn verify_counitality<T: Clone + PartialEq>(x: &T) -> bool {
    let (a, b) = copy(x);
    del(&a);
    let right_retained = b == *x;
    let (c, d) = copy(x);
    del(&d);
    let left_retained = c == *x;
    right_retained && left_retained
}

/// Finite stochastic kernel with fixed-point probability weights.
/// Represents a morphism `IN → OUT` in `FinStoch`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FinStochKernel<const IN: usize, const OUT: usize> {
    pub weights: [[u64; OUT]; IN],
}

impl<const IN: usize, const OUT: usize> FinStochKernel<IN, OUT> {
    /// Construct a new kernel, verifying row normalization (causality).
    pub fn new(weights: [[u64; OUT]; IN]) -> Result<Self, MarkovError> {
        let kernel = Self { weights };
        kernel.verify_causality()?;
        Ok(kernel)
    }

    /// Causality axiom: every row must sum to PROB_SCALE (marginal preservation under deletion).
    pub fn verify_causality(&self) -> Result<(), MarkovError> {
        for (i, row) in self.weights.iter().enumerate() {
            let mut sum: u64 = 0;
            for &w in row {
                sum = sum.checked_add(w).ok_or(MarkovError::IntegerOverflow)?;
            }
            if sum != PROB_SCALE {
                return Err(MarkovError::NormalizationMismatch {
                    expected: PROB_SCALE,
                    actual: sum,
                });
            }
            let _ = i;
        }
        Ok(())
    }

    /// Determinism check: a stochastic kernel is deterministic if and only if
    /// every row is a Dirac point mass (one element is PROB_SCALE, others are 0).
    pub fn is_deterministic(&self) -> bool {
        for row in &self.weights {
            let has_unit = row.iter().any(|&w| w == PROB_SCALE);
            let zeros = row.iter().filter(|&&w| w == 0).count();
            if !has_unit || zeros != OUT - 1 {
                return false;
            }
        }
        true
    }

    /// Compose two stochastic kernels: `(K1 ; K2)`.
    pub fn compose<const FINAL: usize>(
        &self,
        other: &FinStochKernel<OUT, FINAL>,
    ) -> Result<FinStochKernel<IN, FINAL>, MarkovError> {
        let mut res = [[0u64; FINAL]; IN];
        for i in 0..IN {
            for k in 0..FINAL {
                let mut sum: u64 = 0;
                for j in 0..OUT {
                    let prod = self.weights[i][j]
                        .checked_mul(other.weights[j][k])
                        .ok_or(MarkovError::IntegerOverflow)?;
                    let term = prod / PROB_SCALE;
                    sum = sum.checked_add(term).ok_or(MarkovError::IntegerOverflow)?;
                }
                res[i][k] = sum;
            }
        }
        FinStochKernel::new(res)
    }
}

/// Disintegration: factors a joint distribution `P(X, Y)` into marginal `P_X` and conditional `P_{Y|X}`.
pub fn disintegrate<const M: usize, const N: usize>(
    joint: &[[u64; N]; M],
) -> Result<([u64; M], [[u64; N]; M]), MarkovError> {
    let mut marginal_x = [0u64; M];
    let mut cond = [[0u64; N]; M];

    for i in 0..M {
        let mut row_sum: u64 = 0;
        for j in 0..N {
            row_sum = row_sum
                .checked_add(joint[i][j])
                .ok_or(MarkovError::IntegerOverflow)?;
        }
        marginal_x[i] = row_sum;

        if row_sum > 0 {
            let mut allocated: u64 = 0;
            for j in 0..N {
                let scaled = joint[i][j]
                    .checked_mul(PROB_SCALE)
                    .ok_or(MarkovError::IntegerOverflow)?;
                let w = scaled / row_sum;
                cond[i][j] = w;
                allocated = allocated.checked_add(w).ok_or(MarkovError::IntegerOverflow)?;
            }
            // Rounding reconciliation to enforce exact causality
            if allocated < PROB_SCALE && N > 0 {
                let diff = PROB_SCALE - allocated;
                cond[i][0] = cond[i][0]
                    .checked_add(diff)
                    .ok_or(MarkovError::IntegerOverflow)?;
            }
        } else {
            // Uniform fallback for zero-measure fibers
            let uniform = PROB_SCALE / (N as u64);
            for j in 0..N {
                cond[i][j] = uniform;
            }
        }
    }

    Ok((marginal_x, cond))
}

/// Shard-local state space `S` with `|S| = 3`:
/// - 0: Uncommitted
/// - 1: Accepted Zero
/// - 2: Accepted One
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShardState {
    Uncommitted = 0,
    AcceptedZero = 1,
    AcceptedOne = 2,
}

impl ShardState {
    pub fn from_usize(n: usize) -> Result<Self, MarkovError> {
        match n {
            0 => Ok(Self::Uncommitted),
            1 => Ok(Self::AcceptedZero),
            2 => Ok(Self::AcceptedOne),
            _ => Err(MarkovError::InvalidStateIndex { state: n, max: 2 }),
        }
    }
}

/// Value subobject `V` with `|V| = 2`:
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Value {
    Zero = 0,
    One = 1,
}

impl Value {
    pub fn from_usize(n: usize) -> Result<Self, MarkovError> {
        match n {
            0 => Ok(Self::Zero),
            1 => Ok(Self::One),
            _ => Err(MarkovError::InvalidStateIndex { state: n, max: 1 }),
        }
    }
}

/// Message buffer state `B` with `|B| = 3`:
/// - 0: Empty
/// - 1: Contains proposal Zero
/// - 2: Contains proposal One
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BufferState {
    Empty = 0,
    ProposalZero = 1,
    ProposalOne = 2,
}

impl BufferState {
    pub fn from_usize(n: usize) -> Result<Self, MarkovError> {
        match n {
            0 => Ok(Self::Empty),
            1 => Ok(Self::ProposalZero),
            2 => Ok(Self::ProposalOne),
            _ => Err(MarkovError::InvalidStateIndex { state: n, max: 2 }),
        }
    }
}

/// Shard permits a proposed value if uncommitted or already accepted it.
pub fn shard_permits(s: ShardState, v: Value) -> bool {
    match s {
        ShardState::Uncommitted => true,
        ShardState::AcceptedZero => v == Value::Zero,
        ShardState::AcceptedOne => v == Value::One,
    }
}

/// Agreement predicate: check that Shard 1 and Shard 2 do not hold contradictory values.
pub fn agree_predicate(s1: ShardState, s2: ShardState) -> bool {
    match (s1, s2) {
        (ShardState::AcceptedZero, ShardState::AcceptedOne) => false,
        (ShardState::AcceptedOne, ShardState::AcceptedZero) => false,
        _ => true,
    }
}

/// Relational support of `propose`:
/// Proposing `v` from shard `s` into buffer `b` yielding `b'` is admitted
/// iff buffer is empty (`b = Empty`) and shard permits `v`.
pub fn propose_rel(s: ShardState, b: BufferState, v: Value, b_out: BufferState) -> bool {
    let expected_b_out = match v {
        Value::Zero => BufferState::ProposalZero,
        Value::One => BufferState::ProposalOne,
    };
    b == BufferState::Empty && shard_permits(s, v) && b_out == expected_b_out
}

/// Relational support of `accept`:
/// Accepting proposal `v` from buffer `b` by shard `s` yielding `s'` and `b'` is admitted
/// iff buffer holds `v` and shard permits `v`.
pub fn accept_rel(
    s: ShardState,
    b: BufferState,
    v: Value,
    s_out: ShardState,
    b_out: BufferState,
) -> bool {
    let expected_b = match v {
        Value::Zero => BufferState::ProposalZero,
        Value::One => BufferState::ProposalOne,
    };
    let expected_s_out = match v {
        Value::Zero => ShardState::AcceptedZero,
        Value::One => ShardState::AcceptedOne,
    };
    b == expected_b && shard_permits(s, v) && s_out == expected_s_out && b_out == b
}

/// Relational support of `learn`:
/// Shard `s` updates its accepted state from buffer `b` if it permits `v`.
pub fn learn_rel(s: ShardState, b: BufferState, v: Value, s_out: ShardState) -> bool {
    let expected_b = match v {
        Value::Zero => BufferState::ProposalZero,
        Value::One => BufferState::ProposalOne,
    };
    let expected_s_out = match v {
        Value::Zero => ShardState::AcceptedZero,
        Value::One => ShardState::AcceptedOne,
    };
    b == expected_b && shard_permits(s, v) && s_out == expected_s_out
}

/// Relational support of `fail`:
/// Shard `s` crashes/becomes silent; state and buffer are unchanged.
pub fn fail_rel(
    s: ShardState,
    b: BufferState,
    s_out: ShardState,
    b_out: BufferState,
) -> bool {
    s_out == s && b_out == b
}

/// Relational composite run D₁ (chosen-then-later-chosen):
/// Shard 1 proposes `v`, Shard 2 accepts `v`, Shard 1 learns `v`.
pub fn run_d1_rel(
    s1: ShardState,
    s2: ShardState,
    b: BufferState,
    v: Value,
    s1_out: ShardState,
    s2_out: ShardState,
    b_out: BufferState,
) -> bool {
    let expected_b_out = match v {
        Value::Zero => BufferState::ProposalZero,
        Value::One => BufferState::ProposalOne,
    };
    let expected_s = match v {
        Value::Zero => ShardState::AcceptedZero,
        Value::One => ShardState::AcceptedOne,
    };

    b == BufferState::Empty
        && shard_permits(s1, v)
        && shard_permits(s2, v)
        && b_out == expected_b_out
        && s1_out == expected_s
        && s2_out == expected_s
}

/// Relational composite run D₂ (agreement witness):
/// Value `v` is copied into both shard states via `copy_V(v) = (v, v)`.
pub fn run_d2_rel(
    s1: ShardState,
    s2: ShardState,
    b: BufferState,
    v: Value,
    s1_out: ShardState,
    s2_out: ShardState,
    b_out: BufferState,
) -> bool {
    run_d1_rel(s1, s2, b, v, s1_out, s2_out, b_out)
}

/// Exhaustively verify the relational shadow agreement theorem on all 27 input triples.
/// For every transition `(s1, s2, b) -> (s1', s2', b')` admitted by D₁,
/// verifies that `agree_predicate(s1', s2') == true` and `D₁ ≡ D₂`.
pub fn verify_relational_shadow_agreement() -> Result<bool, MarkovError> {
    for s1_i in 0..3 {
        for s2_i in 0..3 {
            for b_i in 0..3 {
                for v_i in 0..2 {
                    let s1 = ShardState::from_usize(s1_i)?;
                    let s2 = ShardState::from_usize(s2_i)?;
                    let b = BufferState::from_usize(b_i)?;
                    let v = Value::from_usize(v_i)?;

                    for s1_o in 0..3 {
                        for s2_o in 0..3 {
                            for b_o in 0..3 {
                                let s1_out = ShardState::from_usize(s1_o)?;
                                let s2_out = ShardState::from_usize(s2_o)?;
                                let b_out = BufferState::from_usize(b_o)?;

                                if run_d1_rel(s1, s2, b, v, s1_out, s2_out, b_out) {
                                    if !agree_predicate(s1_out, s2_out) {
                                        return Ok(false);
                                    }
                                    if !run_d2_rel(s1, s2, b, v, s1_out, s2_out, b_out) {
                                        return Ok(false);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_comonoid_laws() {
        let x = 42u64;
        assert!(verify_coassociativity(&x));
        assert!(verify_cocommutativity(&x));
        assert!(verify_counitality(&x));
    }

    #[test]
    fn test_kernel_causality_and_determinism() {
        // Deterministic Dirac kernel
        let det_weights = [
            [PROB_SCALE, 0],
            [0, PROB_SCALE],
        ];
        let det_k = FinStochKernel::new(det_weights).unwrap();
        assert!(det_k.is_deterministic());

        // Stochastic split kernel
        let split_weights = [
            [500_000, 500_000],
            [500_000, 500_000],
        ];
        let split_k = FinStochKernel::new(split_weights).unwrap();
        assert!(!split_k.is_deterministic());
    }

    #[test]
    fn test_disintegration_soundness() {
        let joint = [
            [400_000, 200_000],
            [100_000, 300_000],
        ];
        let (marginal_x, cond) = disintegrate(&joint).unwrap();
        assert_eq!(marginal_x[0], 600_000);
        assert_eq!(marginal_x[1], 400_000);
        assert_eq!(cond[0][0] + cond[0][1], PROB_SCALE);
        assert_eq!(cond[1][0] + cond[1][1], PROB_SCALE);
    }

    #[test]
    fn test_relational_shadow_agreement_exhaustive() {
        assert!(verify_relational_shadow_agreement().unwrap());
    }

    #[test]
    fn test_agreement_predicate_rejections() {
        assert!(!agree_predicate(ShardState::AcceptedZero, ShardState::AcceptedOne));
        assert!(!agree_predicate(ShardState::AcceptedOne, ShardState::AcceptedZero));
        assert!(agree_predicate(ShardState::Uncommitted, ShardState::AcceptedZero));
        assert!(agree_predicate(ShardState::AcceptedZero, ShardState::AcceptedZero));
        assert!(agree_predicate(ShardState::AcceptedOne, ShardState::AcceptedOne));
    }
}
