//! # pirtm-multiplicity-controls — empirical falsification controls (ADR-0172 M7)
//!
//! Required negative controls for the Proof by Resonance workflow, from *Multiplicity and prime
//! indexing* §6–§8. Every empirical resonance claim `H₁` must survive alongside these controls
//! before domain invariance may be claimed:
//!
//! * **Null models `X^{(k)}`** ([`null_models`]) — surrogates preserving each feature's marginal
//!   onset counts while destroying the proposed structure.
//! * **Arbitrary injective encoding `E_q`** ([`arbitrary_labels`]) — distinct, non-prime labels;
//!   if the effect survives, it does not depend on primality.
//! * **Prime relabeling `σ`** ([`permute_labels`]) — a permutation of the prime assignments.
//!
//! The permutation test [`h1_test`] reports a per-mille p-value and rejects the null (`H₁`) only
//! when the observed statistic beats the surrogate distribution under a prespecified criterion.
//!
//! Governing artifacts:
//! * `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M7)
//! * `docs/adr/Multiplicity and prime-indexing.md` §6–§8
//! * `crates/pirtm-multiplicity-resonance/`

#![forbid(unsafe_code)]

use pirtm_multiplicity_resonance as res;
use res::{Features, Weights};

/// Deterministic 64-bit LCG step (Knuth's MMIX constants); used only to seed reproducible shuffles.
fn lcg(state: &mut u64) -> u64 {
    *state = state
        .wrapping_mul(6364136223846793005)
        .wrapping_add(1442695040888963407);
    *state
}

/// The first `k` prime labels `(2, 3, 5, 7, …)`. Fail-closed on `k == 0`.
pub fn prime_labels(k: usize) -> Option<Vec<i64>> {
    if k == 0 {
        return None;
    }
    Some(res::first_primes(k))
}

/// The first `k` arbitrary distinct non-prime labels `(4, 6, 8, 9, …)` for the `E_q` control.
pub fn arbitrary_labels(k: usize) -> Option<Vec<i64>> {
    if k == 0 {
        return None;
    }
    let mut out = Vec::with_capacity(k);
    let mut c = 4i64;
    while out.len() < k {
        if !res::is_prime(c) {
            out.push(c);
        }
        c += 1;
    }
    Some(out)
}

/// Prime relabeling `σ`: a deterministic Fisher–Yates permutation of `labels`.
pub fn permute_labels(labels: &[i64], seed: u64) -> Vec<i64> {
    let mut out = labels.to_vec();
    let mut state = seed ^ 0x9E37_79B9_7F4A_7C15;
    let len = out.len();
    if len > 1 {
        for i in (1..len).rev() {
            let j = (lcg(&mut state) % (i as u64 + 1)) as usize;
            out.swap(i, j);
        }
    }
    out
}

/// A surrogate `X^{(k)}`: shuffle each feature's onsets (a Fisher–Yates permutation of ticks),
/// preserving that feature's marginal onset count while destroying positional structure.
pub fn shuffle_features(features: &[Vec<i64>], seed: u64) -> Option<Features> {
    if features.is_empty() {
        return None;
    }
    let mut state = seed ^ 0xD1B5_4A32_D192_ED03;
    let mut out = Vec::with_capacity(features.len());
    for row in features {
        let mut r = row.clone();
        let len = r.len();
        if len > 1 {
            for i in (1..len).rev() {
                let j = (lcg(&mut state) % (i as u64 + 1)) as usize;
                r.swap(i, j);
            }
        }
        out.push(r);
    }
    Some(out)
}

/// Build `k` surrogate datasets `X^{(1)} … X^{(k)}` preserving marginals.
pub fn null_models(features: &[Vec<i64>], k: usize, seed: u64) -> Option<Vec<Features>> {
    if k == 0 {
        return None;
    }
    let mut out = Vec::with_capacity(k);
    for i in 0..k {
        out.push(shuffle_features(features, seed.wrapping_add(i as u64))?);
    }
    Some(out)
}

/// The resonance statistic `T` used by the falsification harness.
pub fn statistic(
    weights: &Weights,
    reference: &Features,
    generated: &Features,
    labels: &[i64],
) -> Option<i64> {
    res::evaluate(weights, reference, generated, labels).map(|(_, s)| s)
}

/// The feature↔prime harmonic-lock statistic `T = R₂(reference, labels)`: does the label assignment
/// explain the target structure? Used by the arbitrary-label `E_q` and prime-permutation `σ` controls.
pub fn harmonic_lock_statistic(reference: &Features, labels: &[i64]) -> Option<i64> {
    res::r2_harmonic_lock(reference, labels)
}

/// Outcome of a permutation test for `H₁`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct H1Result {
    pub observed: i64,
    pub null_max: i64,
    pub pvalue_permille: i64,
    pub reject_null: bool,
}

/// Permutation test: `reject_null` iff the per-mille p-value `(#{X^{(k)} ≥ observed} + 1)/(k + 1)`
/// is at most `alpha_permille`. Fail-closed (`None`) on an empty surrogate set.
pub fn h1_test(observed: i64, surrogates: &[i64], alpha_permille: i64) -> Option<H1Result> {
    if surrogates.is_empty() {
        return None;
    }
    let ge = surrogates.iter().filter(|&&s| s >= observed).count() as i64;
    let k = surrogates.len() as i64;
    let pvalue = 1000 * (ge + 1) / (k + 1);
    Some(H1Result {
        observed,
        null_max: surrogates.iter().copied().max().unwrap_or(i64::MIN),
        pvalue_permille: pvalue,
        reject_null: pvalue <= alpha_permille,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use res::DEFAULT_WEIGHTS;

    const N: usize = 12;
    const ALPHA: i64 = 50; // 5%

    fn true_labels() -> Vec<i64> {
        prime_labels(2).unwrap() // (2, 3)
    }

    fn test_scaffold() -> (Vec<i64>, Features, Features, Vec<Features>, Vec<i64>) {
        let labels = true_labels();
        let full = res::generate(N, &labels).unwrap();
        let reference = full.clone();
        let surrogates = null_models(&full, 64, 0xC0FFEE).unwrap();
        let surrogate_scores: Vec<i64> = surrogates
            .iter()
            .map(|s| statistic(&DEFAULT_WEIGHTS, &reference, s, &labels).unwrap())
            .collect();
        (labels, reference, full, surrogates, surrogate_scores)
    }

    #[test]
    fn h1_accepts_true_signal() {
        let (labels, reference, full, _surrogates, scores) = test_scaffold();
        let observed = statistic(&DEFAULT_WEIGHTS, &reference, &full, &labels).unwrap();
        let result = h1_test(observed, &scores, ALPHA).unwrap();
        assert!(
            result.reject_null,
            "structured signal must reject the null (p={})",
            result.pvalue_permille
        );
    }

    #[test]
    fn h1_rejected_when_observed_is_a_null_model() {
        let (_labels, reference, _full, _surrogates, scores) = test_scaffold();
        // Observed statistic at the median of the null band: it is not distinguishable from the null.
        let mut sorted = scores.clone();
        sorted.sort_unstable();
        let observed = sorted[sorted.len() / 2];
        let result = h1_test(observed, &scores, ALPHA).unwrap();
        assert!(
            !result.reject_null,
            "a null-model statistic must not be declared significant (p={})",
            result.pvalue_permille
        );
        assert!(result.pvalue_permille > ALPHA);
        let _ = reference;
    }

    #[test]
    fn h1_rejected_over_arbitrary_labels_eq() {
        let (labels, reference, _full, _surrogates, _scores) = test_scaffold();
        let arb = arbitrary_labels(2).unwrap();
        assert_eq!(arb, vec![4, 6]);
        // Null band for the harmonic-lock statistic: labels applied to shuffled references.
        let null_scores: Vec<i64> = null_models(&reference, 64, 7)
            .unwrap()
            .iter()
            .map(|s| harmonic_lock_statistic(s, &labels).unwrap())
            .collect();
        // Prime labels lock to the structure; arbitrary labels do not.
        assert_eq!(harmonic_lock_statistic(&reference, &labels), Some(1000));
        let observed = harmonic_lock_statistic(&reference, &arb).unwrap();
        assert_eq!(observed, 0);
        let result = h1_test(observed, &null_scores, ALPHA).unwrap();
        assert!(!result.reject_null, "arbitrary-label control E_q must reject H1");
    }

    #[test]
    fn prime_relabeling_changes_statistic() {
        let labels = true_labels();
        let reference = res::generate(N, &labels).unwrap();
        let base = statistic(&DEFAULT_WEIGHTS, &reference, &reference, &labels).unwrap();
        assert_eq!(base, 1000);
        let sigma = permute_labels(&labels, 42);
        assert_ne!(sigma, labels, "σ must actually permute");
        assert_eq!(harmonic_lock_statistic(&reference, &sigma), Some(0));
        let permuted = statistic(&DEFAULT_WEIGHTS, &reference, &reference, &sigma).unwrap();
        assert!(permuted < base, "permuting prime labels must destroy the feature↔prime lock");
    }

    #[test]
    fn null_models_preserve_marginals() {
        let labels = true_labels();
        let pattern = res::generate(N, &labels).unwrap();
        for surrogate in null_models(&pattern, 8, 1).unwrap() {
            for (a, b) in pattern.iter().zip(&surrogate) {
                assert_eq!(a.iter().filter(|&&x| x > 0).count(), b.iter().filter(|&&x| x > 0).count());
            }
        }
    }

    #[test]
    fn fail_closed_on_bad_input() {
        assert_eq!(prime_labels(0), None);
        assert_eq!(arbitrary_labels(0), None);
        assert_eq!(shuffle_features(&[], 0), None);
        assert_eq!(null_models(&[vec![1, 0, 0]], 0, 0), None);
        assert_eq!(h1_test(100, &[], 50), None);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// Bounded: the permutation-test p-value is a per-mille count in `[1, 1000]`, and the
    /// reject-null decision is exactly `pvalue ≤ alpha`.
    #[kani::proof]
    fn h1_pvalue_is_bounded() {
        let observed: i64 = kani::any();
        let s0: i64 = kani::any();
        let s1: i64 = kani::any();
        let alpha: i64 = kani::any();
        kani::assume(0 <= observed && observed <= 1000);
        kani::assume(0 <= s0 && s0 <= 1000);
        kani::assume(0 <= s1 && s1 <= 1000);
        kani::assume(0 <= alpha && alpha <= 1000);
        let r = h1_test(observed, &[s0, s1], alpha).unwrap();
        assert!(1 <= r.pvalue_permille && r.pvalue_permille <= 1000);
        assert_eq!(r.reject_null, r.pvalue_permille <= alpha);
    }
}
