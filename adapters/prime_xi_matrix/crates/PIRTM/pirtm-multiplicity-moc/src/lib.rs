//! # pirtm-multiplicity-moc — MOC operator words & anti-coincidence gating (ADR-0172 M6)
//!
//! Runtime mirror of `lean/Multiplicity/MOCRecipes.lean`. Models the Multiplicity Operator
//! Calculus (MOC) toolkit of *Practical Recipes for Rhythm, Scheduling, and Haptic Systems*:
//!
//! * **Prime families** `p ∈ {2, 3, 5, 7}` — binary microstructure, ternary phrasing spine,
//!   quinary ornament, heptadic drift.
//! * **Noncommutative operator words** `N = ∏_{p | n} Ô(p)`: ordered composition of prime-indexed
//!   endomorphisms (`apply_word`); the operator order is observable (`Op` order changes output).
//! * **Anti-coincidence gate** `(1 - [d | t]) A_p^r`: a lower-priority ornamental event is scaled
//!   by `1 - [d | t]`, which is `0` on every tick `t` divisible by the protected divisor `d`.
//!
//! Every entry point is **fail-closed**: a zero divisor, dimension mismatch, or arithmetic
//! overflow yields `None` rather than panicking.
//!
//! Governing artifacts:
//! * `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M6)
//! * `docs/adr/Practical Recipes for Rhythm, Scheduling, and Haptic Systems.md`
//! * `lean/Multiplicity/MOCRecipes.lean`

#![forbid(unsafe_code)]

/// The four foundational MOC prime families and their semantic roles.
pub const PRIME_FAMILIES: [(&str, i64); 4] = [
    ("microstructure", 2),
    ("phrasing", 3),
    ("ornament", 5),
    ("heptadic", 7),
];

/// Look up the prime indexing a named family.
pub fn family_prime(name: &str) -> Option<i64> {
    PRIME_FAMILIES.iter().find(|(n, _)| *n == name).map(|(_, p)| *p)
}

/// A prime-indexed operator: the binary off-beat swap `W(0 1)_2` or a diagonal accent scale.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Op {
    /// `W(0 1)_2`: exchange the on/off-beat slots.
    Swap01,
    /// `scale (s, t)`: multiply slot 0 by `s` and slot 1 by `t`.
    Scale(i64, i64),
}

/// Apply one operator to a two-slot state. Fail-closed on dimension mismatch / overflow.
pub fn apply_op(op: Op, v: &[i64]) -> Option<Vec<i64>> {
    if v.len() != 2 {
        return None;
    }
    match op {
        Op::Swap01 => Some(vec![v[1], v[0]]),
        Op::Scale(a, b) => Some(vec![a.checked_mul(v[0])?, b.checked_mul(v[1])?]),
    }
}

/// Apply an operator word `N = ∏_{p | n} Ô(p)` left-to-right (first operator applied first).
pub fn apply_word(ops: &[Op], v: &[i64]) -> Option<Vec<i64>> {
    let mut cur = v.to_vec();
    for &op in ops {
        cur = apply_op(op, &cur)?;
    }
    Some(cur)
}

/// The Iverson bracket `[d | t]` as an integer indicator. `None` when `d == 0`.
pub fn div_indicator(d: i64, t: i64) -> Option<i64> {
    if d == 0 {
        return None;
    }
    Some(if t % d == 0 { 1 } else { 0 })
}

/// The anti-coincidence gate `(1 - [d | t]) w`. Fail-closed on `d == 0` or overflow.
pub fn anti_coincidence(d: i64, t: i64, w: i64) -> Option<i64> {
    let di = div_indicator(d, t)?;
    Some((1i64.checked_sub(di)?).checked_mul(w)?)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn protected_tick_is_silent() {
        for d in [2i64, 3, 5, 7] {
            for k in [0i64, 1, 2, 5, -3] {
                let t = d * k;
                for w in [-100i64, -1, 1, 42] {
                    assert_eq!(anti_coincidence(d, t, w), Some(0), "d={d} t={t}");
                }
            }
        }
    }

    #[test]
    fn off_tick_is_transparent() {
        // On a tick not divisible by the protected divisor the gate passes the weight through.
        assert_eq!(anti_coincidence(3, 1, 7), Some(7));
        assert_eq!(anti_coincidence(5, 2, -4), Some(-4));
    }

    #[test]
    fn ornament_gated_by_phrasing() {
        // p=5 ornament gated by the p=3 phrasing tier vanishes on ternary ticks.
        assert_eq!(anti_coincidence(3, 9, 11), Some(0));
        assert_eq!(anti_coincidence(3, 10, 11), Some(11));
    }

    #[test]
    fn word_order_matters() {
        let scale = Op::Scale(2, 3);
        let first = apply_word(&[Op::Swap01, scale], &[1, 1]).unwrap();
        let second = apply_word(&[scale, Op::Swap01], &[1, 1]).unwrap();
        assert_eq!(first, vec![2, 3]);
        assert_eq!(second, vec![3, 2]);
        assert_ne!(first, second);
    }

    #[test]
    fn prime_family_mapping() {
        assert_eq!(family_prime("microstructure"), Some(2));
        assert_eq!(family_prime("phrasing"), Some(3));
        assert_eq!(family_prime("ornament"), Some(5));
        assert_eq!(family_prime("heptadic"), Some(7));
        assert_eq!(family_prime("nope"), None);
        let primes: Vec<i64> = PRIME_FAMILIES.iter().map(|(_, p)| *p).collect();
        assert_eq!(primes, vec![2, 3, 5, 7]);
    }

    #[test]
    fn fail_closed_on_bad_input() {
        assert_eq!(div_indicator(0, 5), None);
        assert_eq!(anti_coincidence(0, 5, 1), None);
        assert_eq!(apply_op(Op::Swap01, &[1, 2, 3]), None);
        assert_eq!(apply_word(&[Op::Swap01], &[1]), None);
        assert_eq!(apply_op(Op::Scale(i64::MAX, 1), &[2, 0]), None);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// M6 Binding Gate (bounded): a lower-priority event never triggers on a protected divisor
    /// tick — for symbolic divisor `d ∈ [1, 8]`, tick `t ∈ [-24, 24]`, weight `w ∈ [-5, 5]`,
    /// whenever `d | t` the anti-coincidence gate returns exactly `0`.
    #[kani::proof]
    fn protected_tick_never_triggers() {
        let d: i64 = kani::any();
        let t: i64 = kani::any();
        let w: i64 = kani::any();
        kani::assume(d >= 1 && d <= 8);
        kani::assume(t >= -24 && t <= 24);
        kani::assume(w >= -5 && w <= 5);
        let gated = anti_coincidence(d, t, w).unwrap();
        if t % d == 0 {
            assert_eq!(gated, 0);
        } else {
            assert_eq!(gated, w);
        }
    }
}
