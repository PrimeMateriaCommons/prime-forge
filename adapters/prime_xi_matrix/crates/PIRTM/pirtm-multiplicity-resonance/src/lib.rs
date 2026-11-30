//! # pirtm-multiplicity-resonance — Proof by Resonance (ADR-0172 M7)
//!
//! Layer B implementation of the Proof by Resonance workflow of *Practical Recipes for
//! Rhythm, Scheduling, and Haptic Systems*. The composite resonance score
//!
//! ```text
//! R = λ₁ R₁ + λ₂ R₂ + λ₃ R₃
//! ```
//!
//! aggregates three per-mille metrics over an integer, feature-indexed pattern:
//!
//! * **`R₁` time correlation** — do onset emphases align with the target?
//! * **`R₂` harmonic lock** — does each feature's onset set coincide with the multiples of its
//!   assigned prime label (feature ↔ prime correspondence)?
//! * **`R₃` phase coherence** — do the binary/ternary layers synchronize with the target?
//!
//! All weights and scores are exact integers in per-mille (‰). **No floating point** is used on
//! any path. A pattern is [`Features`] = `Vec<Vec<i64>>`, one integer onset envelope per feature.
//!
//! Governing artifacts:
//! * `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M7)
//! * `docs/adr/Practical Recipes for Rhythm, Scheduling, and Haptic Systems.md`

#![forbid(unsafe_code)]

/// A feature-indexed pattern: `features[f][t]` is the (nonnegative) onset emphasis of feature
/// `f` at tick `t`.
pub type Features = Vec<Vec<i64>>;

/// Nonnegative per-mille weights `(λ₁, λ₂, λ₃)` for the composite score.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Weights {
    pub r1: i64,
    pub r2: i64,
    pub r3: i64,
}

/// The canonical weights: `λ = (400, 300, 300)` per-mille.
pub const DEFAULT_WEIGHTS: Weights = Weights { r1: 400, r2: 300, r3: 300 };

/// The three resonance sub-scores, each in per-mille.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Resonance {
    pub r1: i64,
    pub r2: i64,
    pub r3: i64,
}

/// Test primality by trial division.
pub fn is_prime(n: i64) -> bool {
    if n < 2 {
        return false;
    }
    let mut d = 2i64;
    while d * d <= n {
        if n % d == 0 {
            return false;
        }
        d += 1;
    }
    true
}

/// The first `k` primes.
pub fn first_primes(k: usize) -> Vec<i64> {
    let mut out = Vec::with_capacity(k);
    let mut c = 2i64;
    while out.len() < k {
        if is_prime(c) {
            out.push(c);
        }
        c += 1;
    }
    out
}

/// Prime factorization of `n ≥ 2` as `(prime, exponent)` pairs in ascending order.
pub fn factorize(mut n: i64) -> Option<Vec<(i64, u32)>> {
    if n < 2 {
        return None;
    }
    let mut out = Vec::new();
    let mut d = 2i64;
    while d * d <= n {
        if n % d == 0 {
            let mut e = 0u32;
            while n % d == 0 {
                n /= d;
                e += 1;
            }
            out.push((d, e));
        }
        d += 1;
    }
    if n > 1 {
        out.push((n, 1));
    }
    Some(out)
}

/// All prime powers `p^r` (`1 ≤ r ≤ e`) dividing `n`.
pub fn prime_powers(n: i64) -> Option<Vec<i64>> {
    let factors = factorize(n)?;
    let mut out = Vec::new();
    for (p, e) in factors {
        let mut pw = 1i64;
        for _ in 0..e {
            pw = pw.checked_mul(p)?;
            out.push(pw);
        }
    }
    Some(out)
}

/// A design scaffold: cycle length, factorization, prime-power tiers, and feature→prime labels.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Scaffold {
    pub n: i64,
    pub factors: Vec<(i64, u32)>,
    pub tiers: Vec<i64>,
    pub labels: Vec<i64>,
    pub weights: Weights,
}

/// Build a scaffold for cycle length `n` with `k` prime-labelled features.
pub fn scaffold(n: i64, k: usize) -> Option<Scaffold> {
    let factors = factorize(n)?;
    let tiers = prime_powers(n)?;
    if k == 0 {
        return None;
    }
    Some(Scaffold {
        n,
        factors,
        tiers,
        labels: first_primes(k),
        weights: DEFAULT_WEIGHTS,
    })
}

/// Generate a canonical pattern: feature `f` fires on the multiples of `labels[f]` within `[0, n)`.
pub fn generate(n: usize, labels: &[i64]) -> Option<Features> {
    if labels.is_empty() {
        return None;
    }
    let mut out = Vec::with_capacity(labels.len());
    for &l in labels {
        if l <= 0 {
            return None;
        }
        let step = l as usize;
        let mut row = vec![0i64; n];
        if n > 0 {
            row[0] = 1;
        }
        let mut t = step;
        while t < n {
            row[t] = 1;
            t += step;
        }
        out.push(row);
    }
    Some(out)
}

/// `R₁` — per-mille onset Jaccard similarity between reference and generated, averaged per feature.
pub fn r1_time_correlation(reference: &[Vec<i64>], generated: &[Vec<i64>]) -> Option<i64> {
    if reference.len() != generated.len() || reference.is_empty() {
        return None;
    }
    let mut acc = 0i64;
    for (rf, gf) in reference.iter().zip(generated) {
        if rf.len() != gf.len() || rf.is_empty() {
            return None;
        }
        let mut inter = 0i64;
        let mut uni = 0i64;
        for t in 0..rf.len() {
            let a = rf[t] > 0;
            let b = gf[t] > 0;
            if a && b {
                inter += 1;
            }
            if a || b {
                uni += 1;
            }
        }
        acc += 1000 * inter / uni.max(1);
    }
    Some(acc / reference.len() as i64)
}

/// `R₂` — per-mille fraction of features whose onset set coincides exactly with the multiples of
/// their assigned prime label (feature ↔ prime harmonic lock). Scored against the **reference**
/// structure: the labels must *explain* the target, not merely regenerate themselves.
pub fn r2_harmonic_lock(features: &[Vec<i64>], labels: &[i64]) -> Option<i64> {
    if features.len() != labels.len() || features.is_empty() {
        return None;
    }
    let mut agree = 0i64;
    for (f, &l) in features.iter().zip(labels) {
        if l <= 0 {
            return None;
        }
        let mut ok = true;
        for (t, &v) in f.iter().enumerate() {
            let multiple = (t as i64) % l == 0;
            if (v > 0) != multiple {
                ok = false;
                break;
            }
        }
        if ok {
            agree += 1;
        }
    }
    Some(1000 * agree / features.len() as i64)
}

/// Phase signature bin `(t mod 2, t mod 3)` as an index in `0..4`.
fn phase_bin(t: usize) -> usize {
    let even = if t % 2 == 0 { 1 } else { 0 };
    let third = if t % 3 == 0 { 1 } else { 0 };
    even + 2 * third
}

/// `R₃` — per-mille phase-coherence: histogram intersection of binary/ternary layer signatures over
/// active ticks, averaged per feature.
pub fn r3_phase_coherence(reference: &[Vec<i64>], generated: &[Vec<i64>]) -> Option<i64> {
    if reference.len() != generated.len() || reference.is_empty() {
        return None;
    }
    let mut acc = 0i64;
    for (rf, gf) in reference.iter().zip(generated) {
        if rf.len() != gf.len() || rf.is_empty() {
            return None;
        }
        let mut rc = [0i64; 4];
        let mut gc = [0i64; 4];
        let mut rt = 0i64;
        let mut gt = 0i64;
        for t in 0..rf.len() {
            if rf[t] > 0 {
                rc[phase_bin(t)] += 1;
                rt += 1;
            }
            if gf[t] > 0 {
                gc[phase_bin(t)] += 1;
                gt += 1;
            }
        }
        let inter: i64 = (0..4).map(|b| rc[b].min(gc[b])).sum();
        let denom = rt.max(gt);
        acc += 1000 * inter / denom.max(1);
    }
    Some(acc / reference.len() as i64)
}

/// Composite score `R = (λ₁ R₁ + λ₂ R₂ + λ₃ R₃) / 1000`, in per-mille. Fail-closed on overflow.
pub fn composite(weights: &Weights, r: &Resonance) -> Option<i64> {
    let a = weights.r1.checked_mul(r.r1)?;
    let b = weights.r2.checked_mul(r.r2)?;
    let c = weights.r3.checked_mul(r.r3)?;
    Some((a.checked_add(b)?.checked_add(c)?) / 1000)
}

/// Evaluate all three sub-scores and the composite for one `(reference, generated, labels)` triple.
pub fn evaluate(
    weights: &Weights,
    reference: &[Vec<i64>],
    generated: &[Vec<i64>],
    labels: &[i64],
) -> Option<(Resonance, i64)> {
    let r1 = r1_time_correlation(reference, generated)?;
    let r2 = r2_harmonic_lock(reference, labels)?;
    let r3 = r3_phase_coherence(reference, generated)?;
    let res = Resonance { r1, r2, r3 };
    let score = composite(weights, &res)?;
    Some((res, score))
}

/// The six steps of the Proof by Resonance lifecycle.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Step {
    Scaffold,
    Initialize,
    Optimize,
    GaugeFix,
    Ablate,
    Validate,
}

/// One ablation entry: the composite delta `ΔR` induced by removing a feature.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Ablation {
    pub feature: usize,
    pub delta_r: i64,
}

/// Log of a completed Proof by Resonance lifecycle.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct WorkflowLog {
    pub steps: Vec<(Step, i64)>,
    pub ablations: Vec<Ablation>,
    pub best_feature_count: usize,
}

/// Run the six-step lifecycle (Scaffold, Initialize, Optimize, Gauge-Fix, Ablate, Validate) over
/// `labels`, scoring each candidate against `reference`.
pub fn run_workflow(
    n: usize,
    labels: &[i64],
    reference: &[Vec<i64>],
    weights: &Weights,
) -> Option<WorkflowLog> {
    let full = generate(n, labels)?;
    let full_score = evaluate(weights, reference, &full, labels)?.1;

    // Optimize: forward selection of the single most resonant feature.
    let mut best_feature_count = 0usize;
    let mut best_single = i64::MIN;
    for i in 0..labels.len() {
        let single = generate(n, &labels[i..=i])?;
        let s = evaluate(weights, &reference[i..=i], &single, &labels[i..=i])?.1;
        if s > best_single {
            best_single = s;
            best_feature_count = i + 1;
        }
    }

    // Ablate: leave-one-out sensitivity.
    let mut ablations = Vec::with_capacity(labels.len());
    for i in 0..labels.len() {
        let mut reduced = full.clone();
        for v in reduced[i].iter_mut() {
            *v = 0;
        }
        let s = evaluate(weights, reference, &reduced, labels)?.1;
        ablations.push(Ablation {
            feature: i,
            delta_r: full_score - s,
        });
    }

    let steps = vec![
        (Step::Scaffold, full_score),
        (Step::Initialize, full_score),
        (Step::Optimize, best_single),
        (Step::GaugeFix, full_score),
        (Step::Ablate, full_score),
        (Step::Validate, evaluate(weights, reference, &full, labels)?.1),
    ];

    Some(WorkflowLog {
        steps,
        ablations,
        best_feature_count,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fixture() -> (usize, Vec<i64>, Features) {
        let n = 12usize;
        let labels = vec![2i64, 3];
        let pattern = generate(n, &labels).unwrap();
        (n, labels, pattern)
    }

    #[test]
    fn exact_match_scores_maximal() {
        let (_n, labels, pattern) = fixture();
        let (res, score) = evaluate(&DEFAULT_WEIGHTS, &pattern, &pattern, &labels).unwrap();
        assert_eq!(res, Resonance { r1: 1000, r2: 1000, r3: 1000 });
        assert_eq!(score, 1000);
    }

    #[test]
    fn harmonic_lock_detects_wrong_labels() {
        let (_n, labels, pattern) = fixture();
        assert_eq!(r2_harmonic_lock(&pattern, &labels), Some(1000));
        // Swap the prime labels: features no longer lock to their assigned primes.
        let wrong = vec![3i64, 2];
        assert!(r2_harmonic_lock(&pattern, &wrong).unwrap() < 1000);
    }

    #[test]
    fn factorization_and_tiers() {
        assert_eq!(factorize(108), Some(vec![(2, 2), (3, 3)]));
        assert_eq!(prime_powers(108), Some(vec![2, 4, 3, 9, 27]));
        assert_eq!(first_primes(4), vec![2, 3, 5, 7]);
    }

    #[test]
    fn workflow_has_six_steps_and_sensitive_ablations() {
        let (n, labels, pattern) = fixture();
        let log = run_workflow(n, &labels, &pattern, &DEFAULT_WEIGHTS).unwrap();
        assert_eq!(log.steps.len(), 6);
        assert_eq!(log.steps[0].0, Step::Scaffold);
        assert_eq!(log.steps[5].0, Step::Validate);
        assert_eq!(log.ablations.len(), labels.len());
        assert!(log.ablations.iter().any(|a| a.delta_r != 0), "ablation must detect sensitivity");
    }

    #[test]
    fn fail_closed_on_bad_input() {
        assert_eq!(factorize(1), None);
        assert_eq!(generate(4, &[]), None);
        assert_eq!(generate(4, &[0]), None);
        assert_eq!(r1_time_correlation(&[], &[]), None);
        assert_eq!(r2_harmonic_lock(&[vec![1, 0]], &[2, 3]), None);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// Bounded: with nonnegative weights summing to 1000‰ and sub-scores in [0, 1000]‰, the
    /// composite resonance score is itself a per-mille value in [0, 1000].
    #[kani::proof]
    fn composite_is_per_mille_bounded() {
        let r1: i64 = kani::any();
        let r2: i64 = kani::any();
        let r3: i64 = kani::any();
        let w1: i64 = kani::any();
        let w2: i64 = kani::any();
        let w3: i64 = kani::any();
        kani::assume(0 <= r1 && r1 <= 1000);
        kani::assume(0 <= r2 && r2 <= 1000);
        kani::assume(0 <= r3 && r3 <= 1000);
        kani::assume(0 <= w1 && w1 <= 1000);
        kani::assume(0 <= w2 && w2 <= 1000);
        kani::assume(0 <= w3 && w3 <= 1000);
        kani::assume(w1 + w2 + w3 == 1000);
        let r = Resonance { r1, r2, r3 };
        let w = Weights { r1: w1, r2: w2, r3: w3 };
        let c = composite(&w, &r).unwrap();
        assert!(0 <= c && c <= 1000);
    }
}
