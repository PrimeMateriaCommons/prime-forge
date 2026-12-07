//! S1 differential: the Sentinel Gate's fixed-point verdict pinned to an
//! exact-rational L1 norm (ADR-0058).
//!
//! The hazard ADR-0056 names is that the Gate runs on a *different* operator
//! than the one the Lean bound constrains, making the check meaningless. This
//! module closes that by computing the L1 norm in exact rational arithmetic
//! and asserting the Gate's fixed-point verdict agrees, on a corpus spanning
//! contractive, boundary, expansive and degenerate operators.
//!
//! The L1 norm of a matrix is the maximum absolute column sum:
//!
//! $$\|G\|_1 = \max_j \sum_i |G_{ij}|$$
//!
//! Contractivity is strict: `Accept` iff `‖G‖₁ < 1`.

use crate::ir::{FixedPointScalar, SCALE_GOLDILOCKS};
use crate::sentinel::{SentinelGate, SpectralVerdict};
use num_rational::BigRational;
use num_traits::{Signed, ToPrimitive};

/// A matrix of exact rationals, row-major.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RationalMatrix {
    pub rows: usize,
    pub cols: usize,
    pub entries: Vec<BigRational>,
}

impl RationalMatrix {
    /// Build from row-major entries. Panics if the length is inconsistent —
    /// a malformed corpus is a programming error, not a runtime condition.
    pub fn new(rows: usize, cols: usize, entries: Vec<BigRational>) -> Self {
        assert_eq!(
            rows * cols,
            entries.len(),
            "matrix shape {rows}x{cols} does not match {} entries",
            entries.len()
        );
        Self { rows, cols, entries }
    }

    fn at(&self, r: usize, c: usize) -> &BigRational {
        &self.entries[r * self.cols + c]
    }

    /// Exact L1 norm: the maximum absolute column sum.
    pub fn l1_norm(&self) -> BigRational {
        let mut best = BigRational::from_integer(0.into());
        for c in 0..self.cols {
            let mut sum = BigRational::from_integer(0.into());
            for r in 0..self.rows {
                sum += self.at(r, c).clone().abs();
            }
            if sum > best {
                best = sum;
            }
        }
        best
    }

    /// The exact-rational contractivity verdict: `Accept` iff `‖G‖₁ < 1`.
    pub fn rational_verdict(&self) -> SpectralVerdict {
        if self.l1_norm() < BigRational::from_integer(1.into()) {
            SpectralVerdict::Accept
        } else {
            SpectralVerdict::Reject
        }
    }

    /// Convert the exact norm to the Gate's fixed-point representation.
    ///
    /// The conversion is exact when the norm is a dyadic rational whose
    /// denominator divides `2^40`; otherwise it rounds to nearest, which is
    /// the only honest bridge between the two representations. `None` means
    /// the norm overflowed the fixed-point range.
    pub fn norm_to_fixed_point(&self) -> Option<FixedPointScalar> {
        let scaled = self.l1_norm() * BigRational::from_integer(SCALE_GOLDILOCKS.into());
        // Round to nearest integer, ties away from zero.
        let raw = scaled.round().to_integer();
        // `to_i128` is the overflow check: a norm beyond the fixed-point range
        // yields None rather than a wrapped value.
        Some(FixedPointScalar(raw.to_i128()?))
    }
}

/// One differential case: the matrix, and the bound the Lean side computes.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DifferentialCase {
    pub name: String,
    pub matrix: RationalMatrix,
    /// The bound as an exact rational, as the Lean theorem would state it.
    pub lean_bound: BigRational,
}

impl DifferentialCase {
    pub fn new(name: &str, matrix: RationalMatrix, lean_bound: BigRational) -> Self {
        Self { name: name.to_string(), matrix, lean_bound }
    }
}

/// The outcome of checking one case.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CaseOutcome {
    pub name: String,
    /// Exact norm, as a decimal-free debug string.
    pub norm: String,
    pub lean_bound: String,
    pub gate_verdict: SpectralVerdict,
    pub rational_verdict: SpectralVerdict,
    pub agrees: bool,
}

/// Run the differential over a corpus.
///
/// A case agrees when the Gate's fixed-point verdict equals the exact-rational
/// verdict computed from the matrix, AND the exact norm equals the Lean bound.
/// Any disagreement is reported, never swallowed.
pub fn run_differential(cases: &[DifferentialCase]) -> Vec<CaseOutcome> {
    cases
        .iter()
        .map(|case| {
            let norm = case.matrix.l1_norm();
            let rational = case.matrix.rational_verdict();
            let gate = case
                .matrix
                .norm_to_fixed_point()
                .map(SentinelGate::evaluate_spectral_norm)
                .unwrap_or(SpectralVerdict::Reject);
            let agrees = gate == rational && norm == case.lean_bound;
            CaseOutcome {
                name: case.name.clone(),
                norm: norm.to_string(),
                lean_bound: case.lean_bound.to_string(),
                gate_verdict: gate,
                rational_verdict: rational,
                agrees,
            }
        })
        .collect()
}

/// The standard S1 corpus: contractive, boundary, expansive, degenerate.
pub fn standard_corpus() -> Vec<DifferentialCase> {
    let half = BigRational::new(1.into(), 2.into());
    let one = BigRational::from_integer(1.into());
    let two = BigRational::from_integer(2.into());
    let zero = BigRational::from_integer(0.into());

    // ‖G‖₁ = 1/2 — strictly contractive.
    let contractive = RationalMatrix::new(2, 2, vec![half.clone(), zero.clone(), zero.clone(), half.clone()]);
    // ‖G‖₁ = 1 exactly — boundary, rejected under strict <.
    let boundary = RationalMatrix::new(2, 2, vec![one.clone(), zero.clone(), zero.clone(), one.clone()]);
    // ‖G‖₁ = 2 — expansive.
    let expansive = RationalMatrix::new(2, 2, vec![two.clone(), zero.clone(), zero.clone(), two.clone()]);
    // ‖G‖₁ = 0 — degenerate zero operator.
    let degenerate = RationalMatrix::new(2, 2, vec![zero.clone(), zero.clone(), zero.clone(), zero.clone()]);
    // Column sums 1/3 + 1/3 + 1/3 = 1 exactly, spread over three rows.
    let third = BigRational::new(1.into(), 3.into());
    let thirds = RationalMatrix::new(
        3,
        1,
        vec![third.clone(), third.clone(), third.clone()],
    );
    // Near-miss: 1 - 1/10^6, which fixed-point represents exactly? 10^6 does
    // not divide 2^40, so this exercises the rounding bridge.
    let near_miss = BigRational::new(999_999.into(), 1_000_000.into());
    let near = RationalMatrix::new(1, 1, vec![near_miss.clone()]);

    vec![
        DifferentialCase::new("contractive_1_2", contractive, half),
        DifferentialCase::new("boundary_1", boundary, one.clone()),
        DifferentialCase::new("expansive_2", expansive, two),
        DifferentialCase::new("degenerate_0", degenerate, zero),
        DifferentialCase::new("thirds_sum_1", thirds, one.clone()),
        DifferentialCase::new("near_miss_1_minus_1e-6", near, near_miss),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn l1_norm_is_max_column_sum() {
        // Column 0 sums to 1/2 + 1/4 = 3/4; column 1 sums to 1/2.
        let m = RationalMatrix::new(
            2,
            2,
            vec![
                BigRational::new(1.into(), 2.into()),
                BigRational::new(1.into(), 2.into()),
                BigRational::new(1.into(), 4.into()),
                BigRational::new(0.into(), 1.into()),
            ],
        );
        assert_eq!(m.l1_norm(), BigRational::new(3.into(), 4.into()));
    }

    #[test]
    fn l1_norm_uses_absolute_values() {
        // One column holding -3/4 and 3/4: the column sum is |−3/4| + |3/4| = 3/2.
        let m = RationalMatrix::new(
            2,
            1,
            vec![
                BigRational::new((-3).into(), 4.into()),
                BigRational::new(3.into(), 4.into()),
            ],
        );
        assert_eq!(m.l1_norm(), BigRational::new(3.into(), 2.into()));
    }

    #[test]
    fn standard_corpus_all_agrees() {
        let outcomes = run_differential(&standard_corpus());
        for o in &outcomes {
            assert!(o.agrees, "case {} disagrees: {o:?}", o.name);
        }
    }

    #[test]
    fn corpus_spans_all_four_regimes() {
        let outcomes = run_differential(&standard_corpus());
        let accepts = outcomes.iter().filter(|o| o.rational_verdict == SpectralVerdict::Accept).count();
        let rejects = outcomes.len() - accepts;
        assert!(accepts >= 2, "expected contractive cases, got {accepts}");
        assert!(rejects >= 2, "expected boundary/expansive cases, got {rejects}");
    }

    // The boundary case must be Rejected: contractivity is strict.
    #[test]
    fn boundary_is_rejected_not_accepted() {
        let outcomes = run_differential(&standard_corpus());
        let b = outcomes.iter().find(|o| o.name == "boundary_1").unwrap();
        assert_eq!(b.rational_verdict, SpectralVerdict::Reject);
        assert_eq!(b.gate_verdict, SpectralVerdict::Reject);
    }

    // A matrix whose norm exceeds the fixed-point range must not silently pass.
    #[test]
    fn overflowing_norm_is_rejected() {
        // 2^200 exceeds i128::MAX, so the fixed-point conversion must fail.
        let huge_value = BigRational::new(
            num_bigint::BigInt::from(1) << 200,
            num_bigint::BigInt::from(1),
        );
        let huge = RationalMatrix::new(1, 1, vec![huge_value.clone()]);
        assert!(huge.norm_to_fixed_point().is_none());
        let outcomes = run_differential(&[DifferentialCase::new(
            "overflow",
            huge,
            huge_value,
        )]);
        assert_eq!(outcomes[0].gate_verdict, SpectralVerdict::Reject);
    }

    // A disagreement between the exact bound and the matrix must be reported.
    #[test]
    fn wrong_lean_bound_is_flagged() {
        let m = RationalMatrix::new(1, 1, vec![BigRational::new(1.into(), 2.into())]);
        let outcomes = run_differential(&[DifferentialCase::new(
            "misbound",
            m,
            BigRational::from_integer(1.into()),
        )]);
        assert!(!outcomes[0].agrees);
    }
}