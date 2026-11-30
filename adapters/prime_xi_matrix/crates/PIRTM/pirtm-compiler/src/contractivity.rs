//! # Compiler Contractivity-Pair Admission (D6 / ADR-0171)
//!
//! The compiler-side check for the contractivity type algebra
//! `⟨ε₁,δ₁⟩ ⊗ ⟨ε₂,δ₂⟩ = ⟨min(ε₁,ε₂), δ₁·δ₂⟩`. A composition is admitted only
//! when it yields a valid contractivity pair (positive margin, confidence in
//! `[0,1)`); a non-contractive or overflowing composition is rejected.
//!
//! The Lean core proves the matching laws (`compose_contractive`,
//! `compose_epsilon_monotone`, `compose_delta_monotone`,
//! `composeAdmissible_false_iff`); the runtime image lives in
//! `pirtm-contractivity`'s `ContractivityType::compose_admissible`.

#![forbid(unsafe_code)]

use pirtm_contractivity::ContractivityType;

/// The verdict of the composition admission gate.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CompositionVerdict {
    /// The composed pair is a valid contractivity type.
    Admit,
    /// The composition is non-contractive or overflows (fail-closed).
    RejectNonContractive,
}

/// Compiler gate: admit a composition iff it is a valid contractivity pair.
pub fn check_composition(a: ContractivityType, b: ContractivityType) -> CompositionVerdict {
    if a.compose_admissible(b) {
        CompositionVerdict::Admit
    } else {
        CompositionVerdict::RejectNonContractive
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use pirtm_contractivity::Fixed;

    fn rat(num: i64, den: i64) -> Fixed {
        Fixed::from_ratio(num, den).expect("valid ratio")
    }

    fn ct(eps: Fixed, delta: Fixed) -> ContractivityType {
        ContractivityType { epsilon: eps, delta }
    }

    #[test]
    fn admits_valid_composition() {
        let a = ct(rat(1, 2), rat(1, 2));
        let b = ct(rat(1, 4), rat(1, 2));
        assert_eq!(check_composition(a, b), CompositionVerdict::Admit);
    }

    #[test]
    fn rejects_non_contractive_composition() {
        // delta = 2 makes the pair invalid; the product 2 · 1/2 = 1 is not < 1.
        let bad = ct(rat(1, 2), rat(2, 1));
        let good = ct(rat(1, 4), rat(1, 2));
        assert_eq!(
            check_composition(bad, good),
            CompositionVerdict::RejectNonContractive
        );
    }
}

#[cfg(kani)]
mod verification {
    use super::*;
    use pirtm_contractivity::Fixed;

    /// D6: the compiler only admits genuinely contractive compositions.
    #[kani::proof]
    fn compiler_admits_implies_contractive() {
        let eps_a: i64 = kani::any();
        let d_a: i64 = kani::any();
        let eps_b: i64 = kani::any();
        let d_b: i64 = kani::any();
        kani::assume(eps_a >= -(1 << 20) && eps_a <= (1 << 20));
        kani::assume(d_a >= -(1 << 20) && d_a <= (1 << 20));
        kani::assume(eps_b >= -(1 << 20) && eps_b <= (1 << 20));
        kani::assume(d_b >= -(1 << 20) && d_b <= (1 << 20));
        let a = ContractivityType { epsilon: Fixed::from_raw(eps_a), delta: Fixed::from_raw(d_a) };
        let b = ContractivityType { epsilon: Fixed::from_raw(eps_b), delta: Fixed::from_raw(d_b) };
        if check_composition(a, b) == CompositionVerdict::Admit {
            let c = a.compose(b).expect("admitted composition exists");
            assert!(c.is_contractive_type(), "D6: compiler admitted a non-contractive composition");
        }
    }
}
