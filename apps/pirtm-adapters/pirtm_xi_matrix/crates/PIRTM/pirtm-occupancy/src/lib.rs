//! # PIRTM Occupancy Core (D2 / ADR-0171)
//!
//! Pauli exclusion (at most two occupants per key, alpha then beta) and Hund
//! multiplicity `M = n_unpaired + 1`, with the term-order gate that forces
//! horizontal distribution before pairing.
//!
//! The Lean 4 core (`lean/Core/HundianSocialPhysics.lean`) proves the capacity
//! bound, the spin allocation, and the multiplicity monotonicity lemmas. The
//! Kani harnesses at the bottom of this file discharge the same obligations
//! over the compiled binary by bounded model checking.

#![forbid(unsafe_code)]

/// A Pauli key `K = (role, slot, period)` addressing one governance slot.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PauliKey {
    /// Role class.
    pub role: u16,
    /// Slot identifier.
    pub slot: u16,
    /// Period identifier.
    pub period: u16,
}

/// The two spin channels a slot can carry.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SpinTag {
    /// Primary occupant with direct operational authority.
    Alpha,
    /// Secondary, paired or observational occupant.
    Beta,
}

/// The Pauli capacity bound: at most two occupants per key.
pub const CAPACITY: usize = 2;

/// The two occupation channels of one Pauli slot.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct SlotState {
    /// Whether the alpha (primary) channel is occupied.
    pub alpha: bool,
    /// Whether the beta (paired) channel is occupied.
    pub beta: bool,
}

impl SlotState {
    /// An empty slot.
    pub const fn empty() -> Self {
        SlotState { alpha: false, beta: false }
    }

    /// Number of occupants currently in the slot.
    pub const fn occupancy(self) -> usize {
        self.alpha as usize + self.beta as usize
    }

    /// The slot holds both an alpha and a beta occupant.
    pub const fn is_full(self) -> bool {
        self.alpha && self.beta
    }

    /// The slot holds a single unpaired alpha occupant.
    pub const fn is_unpaired(self) -> bool {
        self.alpha && !self.beta
    }

    /// The slot holds no occupant.
    pub const fn is_empty(self) -> bool {
        !self.alpha && !self.beta
    }

    /// Admits one occupant into the next free channel. Returns the assigned
    /// spin, or `None` when the slot is already at capacity. This is the only
    /// mutation path, so capacity can never be exceeded.
    pub fn admit(&mut self) -> Option<SpinTag> {
        if !self.alpha {
            self.alpha = true;
            Some(SpinTag::Alpha)
        } else if !self.beta {
            self.beta = true;
            Some(SpinTag::Beta)
        } else {
            None
        }
    }
}

/// Spin allocation by occupation index; indices `0` and `1` only.
pub fn spin_for_occupant(index: usize) -> Option<SpinTag> {
    match index {
        0 => Some(SpinTag::Alpha),
        1 => Some(SpinTag::Beta),
        _ => None,
    }
}

/// Hund's total multiplicity `M = n_unpaired + 1`.
pub const fn multiplicity(n_unpaired: usize) -> usize {
    n_unpaired + 1
}

/// Outcome of the Pauli / term-order gate.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Admission {
    /// A single alpha occupant is admitted.
    Single(SpinTag),
    /// A beta occupant is paired (only when no empty degenerate slot remains).
    Pair(SpinTag),
    /// The occupant takes a hierarchical (non-degenerate) single slot.
    Hierarchy,
    /// Pauli exclusion: the key already holds two occupants.
    RejectedPauli,
    /// Hund's first rule: pairing is blocked while an empty degenerate slot exists.
    RejectedTermOrder,
}

/// The Pauli/term-order gate, mirroring `evaluatePauliGate` in the Lean core.
pub fn evaluate_pauli_gate(
    occupants: usize,
    empty_slots_in_d: usize,
    degenerate: bool,
) -> Admission {
    if occupants >= CAPACITY {
        Admission::RejectedPauli
    } else if occupants == 1 {
        if degenerate {
            if empty_slots_in_d > 0 {
                Admission::RejectedTermOrder
            } else {
                Admission::Pair(SpinTag::Beta)
            }
        } else {
            Admission::Hierarchy
        }
    } else if degenerate {
        Admission::Single(SpinTag::Alpha)
    } else {
        Admission::Hierarchy
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn capacity_is_two() {
        let mut slot = SlotState::empty();
        assert_eq!(slot.admit(), Some(SpinTag::Alpha));
        assert_eq!(slot.admit(), Some(SpinTag::Beta));
        assert_eq!(slot.admit(), None);
        assert_eq!(slot.occupancy(), CAPACITY);
        assert!(slot.is_full());
    }

    #[test]
    fn unpaired_alpha_is_single() {
        let mut slot = SlotState::empty();
        slot.admit();
        assert!(slot.is_unpaired());
        assert_eq!(slot.occupancy(), 1);
    }

    #[test]
    fn spin_allocation_is_alpha_then_beta() {
        assert_eq!(spin_for_occupant(0), Some(SpinTag::Alpha));
        assert_eq!(spin_for_occupant(1), Some(SpinTag::Beta));
        assert_eq!(spin_for_occupant(2), None);
    }

    #[test]
    fn gate_rejects_third_occupant() {
        assert_eq!(evaluate_pauli_gate(2, 0, true), Admission::RejectedPauli);
        assert_eq!(evaluate_pauli_gate(3, 5, false), Admission::RejectedPauli);
    }

    #[test]
    fn term_order_blocks_pairing_when_empty_exists() {
        assert_eq!(evaluate_pauli_gate(1, 1, true), Admission::RejectedTermOrder);
        assert_eq!(evaluate_pauli_gate(1, 0, true), Admission::Pair(SpinTag::Beta));
    }

    #[test]
    fn multiplicity_is_unpaired_plus_one() {
        assert_eq!(multiplicity(0), 1);
        assert_eq!(multiplicity(5), 6);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// D2 capacity invariant: the only mutation path (`admit`) can never push a
    /// slot past two occupants, for any number of admission attempts.
    #[kani::proof]
    #[kani::unwind(6)]
    fn occupancy_respects_capacity() {
        let mut slot = SlotState::empty();
        let n: u8 = kani::any();
        kani::assume(n <= 4);
        let mut i: u8 = 0;
        while i < n {
            let _ = slot.admit();
            i += 1;
        }
        assert!(slot.occupancy() <= CAPACITY, "D2: Pauli capacity exceeded");
    }

    /// D2 exclusion: a full slot admits nothing further.
    #[kani::proof]
    fn full_slot_admits_nothing() {
        let mut slot = SlotState { alpha: true, beta: true };
        assert!(slot.admit().is_none(), "D2: third occupant admitted");
        assert!(slot.occupancy() == CAPACITY);
    }

    /// D2 spin allocation: no spin exists at or beyond capacity.
    #[kani::proof]
    fn spin_allocation_stops_at_capacity() {
        let n: usize = kani::any();
        kani::assume(n >= 2 && n <= 8);
        assert!(spin_for_occupant(n).is_none(), "D2: spin assigned beyond capacity");
    }

    /// D2 gate: the Pauli gate rejects whenever capacity is reached.
    #[kani::proof]
    fn gate_rejects_at_capacity() {
        let occupants: usize = kani::any();
        let empty: usize = kani::any();
        let degenerate: bool = kani::any();
        kani::assume(occupants >= 2 && occupants <= 8);
        assert_eq!(
            evaluate_pauli_gate(occupants, empty, degenerate),
            Admission::RejectedPauli,
            "D2: gate admitted a third occupant"
        );
    }

    /// D2 term-order: pairing is blocked while an empty degenerate slot exists.
    #[kani::proof]
    fn term_order_blocks_pairing() {
        let empty: usize = kani::any();
        let degenerate: bool = kani::any();
        kani::assume(empty > 0 && empty <= 8);
        kani::assume(degenerate);
        assert_eq!(
            evaluate_pauli_gate(1, empty, degenerate),
            Admission::RejectedTermOrder,
            "D2: term-order gate allowed premature pairing"
        );
    }

    /// D2 monotonicity: multiplicity is order-preserving in the unpaired count,
    /// so adding unpaired occupants can never lower `M`.
    #[kani::proof]
    fn multiplicity_monotone() {
        let a: usize = kani::any();
        let b: usize = kani::any();
        kani::assume(a <= b && b <= 64);
        assert!(multiplicity(a) <= multiplicity(b), "D2: multiplicity not monotone");
    }
}
