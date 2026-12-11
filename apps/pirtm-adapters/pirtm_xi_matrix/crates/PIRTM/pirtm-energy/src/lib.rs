//! # PIRTM Energy Ledger (D3 / ADR-0171)
//!
//! Period-0 energy ledger `E = V_pair − V_nuc` with nonnegative friction
//! (`V_pair`, repulsive) and attraction (`V_nuc`, binding) components, the
//! ground-state comparison, and the fail-closed commit guard.
//!
//! The Lean 4 core (`lean/Core/EnergyLedger.lean`) proves the ledger bounds
//! (`energy_le_friction`, `energy_ge_neg_attraction`), the balance lemma, and
//! the commit-guard soundness. The Kani harnesses at the bottom of this file
//! discharge the same obligations over the compiled binary.

#![forbid(unsafe_code)]

/// A period-0 energy state. Both components are `u64`, hence nonnegative by
/// construction; totals are computed in `i128` to rule out overflow.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct EnergyState {
    /// Friction ledger `V_pair ≥ 0` (repulsive forces, conflict, cost).
    pub friction: u64,
    /// Attraction ledger `V_nuc ≥ 0` (binding forces, cohesion, mutual aid).
    pub attraction: u64,
}

impl EnergyState {
    /// Builds an energy state from nonnegative components.
    pub const fn new(friction: u64, attraction: u64) -> Self {
        EnergyState { friction, attraction }
    }

    /// Total energy `E = V_pair − V_nuc`.
    pub const fn total(&self) -> i128 {
        self.friction as i128 - self.attraction as i128
    }

    /// The ledger floor: `−V_nuc`, the lowest energy the attraction can supply.
    pub const fn floor(&self) -> i128 {
        -(self.attraction as i128)
    }

    /// The ledger ceiling: `V_pair`.
    pub const fn ceiling(&self) -> i128 {
        self.friction as i128
    }

    /// Ground-state comparison: `self` is a ground state relative to `other`
    /// iff its total energy is no greater.
    pub fn is_ground_state(&self, other: &EnergyState) -> bool {
        self.total() <= other.total()
    }

    /// The commit guard: an update from `current` to `candidate` is admissible
    /// iff it does not raise the total energy (no move away from ground state).
    pub fn admits_update(current: &EnergyState, candidate: &EnergyState) -> bool {
        candidate.total() <= current.total()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn energy_is_friction_minus_attraction() {
        let st = EnergyState::new(3, 5);
        assert_eq!(st.total(), -2);
        assert_eq!(st.floor(), -5);
        assert_eq!(st.ceiling(), 3);
    }

    #[test]
    fn attraction_dominates_to_negative_energy() {
        let a = EnergyState::new(1, 10);
        let b = EnergyState::new(1, 2);
        assert!(a.is_ground_state(&b));
        assert!(!b.is_ground_state(&a));
    }

    #[test]
    fn balanced_state_has_zero_energy() {
        assert_eq!(EnergyState::new(7, 7).total(), 0);
    }

    #[test]
    fn commit_guard_refuses_energy_increase() {
        let current = EnergyState::new(2, 4); // E = -2
        let worse = EnergyState::new(9, 3); // E = 6
        let better = EnergyState::new(2, 9); // E = -7
        assert!(!EnergyState::admits_update(&current, &worse));
        assert!(EnergyState::admits_update(&current, &better));
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// D3 ledger bounds: for any state, `floor ≤ E ≤ ceiling`.
    #[kani::proof]
    fn energy_within_ledger_bounds() {
        let st = EnergyState::new(kani::any(), kani::any());
        assert!(st.floor() <= st.total(), "D3: energy below ledger floor");
        assert!(st.total() <= st.ceiling(), "D3: energy above ledger ceiling");
    }

    /// D3 no negative-ledger commit: an accepted commit never drives the total
    /// energy below the ledger floor.
    #[kani::proof]
    fn no_negative_ledger_commit() {
        let current = EnergyState::new(kani::any(), kani::any());
        let candidate = EnergyState::new(kani::any(), kani::any());
        if EnergyState::admits_update(&current, &candidate) {
            assert!(
                candidate.floor() <= candidate.total(),
                "D3: committed a state below the ledger floor"
            );
        }
    }

    /// D3 commit-guard soundness: admission implies non-increasing energy.
    #[kani::proof]
    fn commit_guard_sound() {
        let current = EnergyState::new(kani::any(), kani::any());
        let candidate = EnergyState::new(kani::any(), kani::any());
        if EnergyState::admits_update(&current, &candidate) {
            assert!(
                candidate.total() <= current.total(),
                "D3: commit guard admitted an energy increase"
            );
        }
    }

    /// D3 ground-state selection: the selected ground state has minimal energy.
    #[kani::proof]
    fn ground_state_is_minimal() {
        let a = EnergyState::new(kani::any(), kani::any());
        let b = EnergyState::new(kani::any(), kani::any());
        if a.is_ground_state(&b) {
            assert!(a.total() <= b.total(), "D3: ground state not minimal");
        }
    }

    /// D3 monotone descent: a sequence of accepted commits never increases
    /// total energy across steps.
    #[kani::proof]
    #[kani::unwind(6)]
    fn commits_never_increase_energy() {
        let mut current = EnergyState::new(kani::any(), kani::any());
        let n: u8 = kani::any();
        kani::assume(n <= 4);
        let mut i: u8 = 0;
        while i < n {
            let candidate = EnergyState::new(kani::any(), kani::any());
            if EnergyState::admits_update(&current, &candidate) {
                let prev = current.total();
                current = candidate;
                assert!(current.total() <= prev, "D3: commit raised total energy");
            }
            i += 1;
        }
    }
}
