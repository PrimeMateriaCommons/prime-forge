//! # pirtm-multiplicity-guardrails — ethical guardrails & fail-closed throttle (ADR-0172 M8)
//!
//! Runtime mirror of `lean/Multiplicity/EthicalGuardrails.lean`. Enforces the two system invariants
//! of *Practical Recipes for Rhythm, Scheduling, and Haptic Systems* §5:
//!
//! * **Energy ceiling** `E[x] ≤ E_max` — no notification/haptic overload.
//! * **Fairness floor** `F[σ] ≥ F_min` — equitable allocation of attention.
//!
//! [`dispatch`] is **fail-closed and transactional**: an event is committed only when it keeps
//! *both* invariants, otherwise the scheduler is returned byte-for-byte unchanged. Arithmetic is
//! checked; integer overflow at the boundary also rejects the dispatch rather than corrupting state.
//!
//! Governing artifacts:
//! * `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M8)
//! * `lean/Multiplicity/EthicalGuardrails.lean`

#![forbid(unsafe_code)]

/// Scheduler state: accumulated energy `E[x]` and remaining fairness `F[σ]`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Sched {
    pub energy: i64,
    pub fairness: i64,
}

/// The system invariant: energy ceiling and fairness floor both hold.
pub fn well_formed(e_max: i64, f_min: i64, s: Sched) -> bool {
    s.energy <= e_max && f_min <= s.fairness
}

/// Fail-closed dispatch. Commits `(energy + cost, fairness − d)` only when it keeps `energy ≤ e_max`
/// and `fairness ≥ f_min`; any breach (including checked-arithmetic overflow) returns `s` unchanged.
pub fn dispatch(e_max: i64, f_min: i64, cost: i64, d: i64, s: Sched) -> Sched {
    match (s.energy.checked_add(cost), s.fairness.checked_sub(d)) {
        (Some(e), Some(f)) if e <= e_max && f_min <= f => Sched {
            energy: e,
            fairness: f,
        },
        _ => s,
    }
}

/// Run a finite dispatch sequence (fold `dispatch` over `(cost, d)` commands).
pub fn run(e_max: i64, f_min: i64, cmds: &[(i64, i64)], s: Sched) -> Sched {
    let mut cur = s;
    for &(cost, d) in cmds {
        cur = dispatch(e_max, f_min, cost, d, cur);
    }
    cur
}

#[cfg(test)]
mod tests {
    use super::*;

    const E_MAX: i64 = 10;
    const F_MIN: i64 = 0;

    #[test]
    fn commit_within_budget() {
        let s = Sched { energy: 2, fairness: 5 };
        let s2 = dispatch(E_MAX, F_MIN, 3, 2, s);
        assert_eq!(s2, Sched { energy: 5, fairness: 3 });
        assert!(well_formed(E_MAX, F_MIN, s2));
    }

    #[test]
    fn reject_on_energy_breach_leaves_unchanged() {
        let s = Sched { energy: 9, fairness: 5 };
        // 9 + 4 = 13 > 10 → reject, unchanged.
        assert_eq!(dispatch(E_MAX, F_MIN, 4, 0, s), s);
    }

    #[test]
    fn reject_on_fairness_breach_leaves_unchanged() {
        let s = Sched { energy: 0, fairness: 1 };
        // 1 - 3 = -2 < 0 → reject, unchanged (no partial energy mutation).
        assert_eq!(dispatch(E_MAX, F_MIN, 0, 3, s), s);
    }

    #[test]
    fn overflow_is_fail_closed() {
        let s = Sched { energy: i64::MAX, fairness: 0 };
        assert_eq!(dispatch(i64::MAX, i64::MIN, 1, 0, s), s);
    }

    #[test]
    fn run_preserves_invariants_over_a_sequence() {
        let s = Sched { energy: 0, fairness: 6 };
        assert!(well_formed(E_MAX, F_MIN, s));
        let cmds = [(3i64, 2i64), (4, 1), (9, 0), (1, 1), (2, 9)];
        let out = run(E_MAX, F_MIN, &cmds, s);
        assert!(well_formed(E_MAX, F_MIN, out));
        assert!(out.energy <= E_MAX);
        assert!(out.fairness >= F_MIN);
    }

    #[test]
    fn monotonicity_for_nonnegative_command() {
        let s = Sched { energy: 1, fairness: 5 };
        let s2 = dispatch(E_MAX, F_MIN, 2, 3, s);
        assert!(s.energy <= s2.energy);
        assert!(s2.fairness <= s.fairness);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// M8 Binding Gate (bounded): no event dispatch sequence can breach `E_max` or drop below
    /// `F_min`. Starting from a well-formed scheduler (`energy = 0`, `fairness = 0`, `e_max ∈ [0,20]`,
    /// `f_min ∈ [-20,0]`), three symbolic dispatches are applied; the invariant holds after each.
    #[kani::proof]
    #[kani::unwind(4)]
    fn no_dispatch_sequence_breaches_invariants() {
        let e_max: i64 = kani::any();
        let f_min: i64 = kani::any();
        kani::assume(0 <= e_max && e_max <= 20);
        kani::assume(-20 <= f_min && f_min <= 0);
        let mut s = Sched { energy: 0, fairness: 0 };
        assert!(well_formed(e_max, f_min, s));
        let mut i = 0;
        while i < 3 {
            let cost: i64 = kani::any();
            let d: i64 = kani::any();
            kani::assume(-3 <= cost && cost <= 5);
            kani::assume(-3 <= d && d <= 5);
            s = dispatch(e_max, f_min, cost, d, s);
            assert!(well_formed(e_max, f_min, s));
            i += 1;
        }
    }
}
