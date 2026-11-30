namespace P2CCore

/--
  Pure Lean 4 Core Module for ADR-064 Hundian Social Physics & Occupancy Governance.
  Zero-Mathlib compliant. Axiom-clean.

  Formally models Pauli key capacity, term-order rules, spin calculation,
  and multiplicity derivation: M = n_unpaired + 1.
--/

structure PauliKey where
  roleClass : String
  slotId : String
  periodId : String
  deriving Repr, DecidableEq

inductive SpinTag where
  | Alpha
  | Beta
  deriving Repr, DecidableEq

inductive GateResult where
  | OkSingle (sigma : SpinTag)
  | OkPair (sigma : SpinTag)
  | OkHierarchy
  | OkDualHatWaiver (sigma : Option SpinTag)
  | RejUnknownClass
  | RejDualHat
  | RejPauli
  | RejTermOrder
  deriving Repr, DecidableEq

def calculateMultiplicity (nUnpaired : Nat) : Nat :=
  nUnpaired + 1

theorem half_fill_max_multiplicity (numSlots : Nat) :
    calculateMultiplicity numSlots = numSlots + 1 := by
  rfl

theorem closed_shell_singlet_multiplicity :
    calculateMultiplicity 0 = 1 := by
  rfl

def evaluatePauliGate (occupantsCount : Nat) (emptySlotsInD : Nat) (isDegenerate : Bool) : GateResult :=
  if occupantsCount >= 2 then
    GateResult.RejPauli
  else if occupantsCount == 1 then
    if isDegenerate then
      if emptySlotsInD > 0 then
        GateResult.RejTermOrder
      else
        GateResult.OkPair SpinTag.Beta
    else
      GateResult.OkHierarchy
  else
    if isDegenerate then
      GateResult.OkSingle SpinTag.Alpha
    else
      GateResult.OkHierarchy

theorem pauli_exclusion_rejects_third_occupant (emptySlots : Nat) (isDeg : Bool) :
    evaluatePauliGate 2 emptySlots isDeg = GateResult.RejPauli := by
  rfl

theorem term_order_allows_pairing_when_all_slots_filled :
    evaluatePauliGate 1 0 true = GateResult.OkPair SpinTag.Beta := by
  rfl

theorem non_degenerate_second_occupant_returns_hierarchy (emptySlots : Nat) :
    evaluatePauliGate 1 emptySlots false = GateResult.OkHierarchy := by
  rfl

/-!
  ## D2 — Pauli Occupancy Channels and Hund Multiplicity

  A slot carries two occupation channels: a primary `alpha` occupant and a
  paired `beta` occupant. The Pauli capacity bound `occupancy ≤ 2` and Hund's
  total multiplicity `M = n_unpaired + 1` are stated as exact `Nat` functions
  and discharged without `sorry` or any external library.
-/

/-- The two occupation channels of a single Pauli slot. -/
structure SlotState where
  alphaOccupied : Bool
  betaOccupied : Bool
  deriving Repr, DecidableEq

namespace SlotState

/-- The Pauli capacity bound: at most two occupants per key. -/
def capacity : Nat := 2

/-- Number of occupants currently occupying the slot. -/
def occupancy (s : SlotState) : Nat :=
  (if s.alphaOccupied then 1 else 0) + (if s.betaOccupied then 1 else 0)

/-- The slot holds both an alpha and a beta occupant. -/
def isFull (s : SlotState) : Bool := s.alphaOccupied && s.betaOccupied

/-- The slot holds a single unpaired alpha occupant. -/
def isUnpaired (s : SlotState) : Bool := s.alphaOccupied && !s.betaOccupied

/-- The slot holds no occupant. -/
def isEmpty (s : SlotState) : Bool := !s.alphaOccupied && !s.betaOccupied

/-- Pauli exclusion: no slot ever exceeds the capacity of two. -/
theorem occupancy_le_capacity (s : SlotState) : s.occupancy ≤ capacity := by
  cases s with
  | mk a b => cases a <;> cases b <;> decide

/-- A slot is at capacity exactly when both spin channels are occupied. -/
theorem occupancy_two_iff_full (s : SlotState) :
    s.occupancy = 2 ↔ s.alphaOccupied = true ∧ s.betaOccupied = true := by
  cases s with
  | mk a b => cases a <;> cases b <;> decide

/-- An unpaired slot is a single alpha occupant with no beta partner. -/
theorem unpaired_single_channel (s : SlotState) :
    s.isUnpaired = true ↔ s.alphaOccupied = true ∧ s.betaOccupied = false := by
  cases s with
  | mk a b => cases a <;> cases b <;> decide

/-- An unpaired slot contributes exactly one occupant. -/
theorem unpaired_occupancy_one (s : SlotState) (h : s.isUnpaired = true) :
    s.occupancy = 1 := by
  cases s with
  | mk a b => cases a <;> cases b <;> simp_all [isUnpaired, occupancy]

end SlotState

/-- Spin allocation by occupation index: only indices `0` and `1` are admitted. -/
def spinForOccupant (index : Nat) : Option SpinTag :=
  if index = 0 then some SpinTag.Alpha
  else if index = 1 then some SpinTag.Beta
  else none

/-- The primary occupant is always the alpha (authority) spin. -/
theorem first_occupant_is_alpha : spinForOccupant 0 = some SpinTag.Alpha := rfl

/-- The secondary occupant is always the beta (paired) spin. -/
theorem second_occupant_is_beta : spinForOccupant 1 = some SpinTag.Beta := rfl

/-- No third occupant exists: spin allocation is empty beyond capacity. -/
theorem spinForOccupant_capacity (n : Nat) (h : 2 ≤ n) : spinForOccupant n = none := by
  unfold spinForOccupant
  have h0 : ¬ (n = 0) := by omega
  have h1 : ¬ (n = 1) := by omega
  simp [h0, h1]

/-- Pauli exclusion at the gate: two occupants must reject a third. -/
theorem pauli_gate_rejects_at_capacity (n empty : Nat) (deg : Bool) (h : 2 ≤ n) :
    evaluatePauliGate n empty deg = GateResult.RejPauli := by
  unfold evaluatePauliGate
  simp [h]

/-- Hund's first rule: while an empty degenerate slot exists, pairing is
  blocked, forcing horizontal distribution before doubling occupancy. -/
theorem term_order_forces_horizontal_expansion (empty : Nat) (h : 0 < empty) :
    evaluatePauliGate 1 empty true = GateResult.RejTermOrder := by
  unfold evaluatePauliGate
  simp [h]

/-- Number of singly-occupied (unpaired alpha) slots. -/
def nUnpaired (slots : List SlotState) : Nat :=
  (slots.filter (fun s => s.isUnpaired)).length

/-- Hund's total multiplicity `M = n_unpaired + 1`. -/
def multiplicity (slots : List SlotState) : Nat :=
  nUnpaired slots + 1

/-- Closed-shell singlet: no unpaired occupants yields `M = 1`. -/
theorem closed_shell_multiplicity : multiplicity [] = 1 := rfl

/-- Appending one unpaired slot raises `n_unpaired` by exactly one. -/
theorem nUnpaired_append_unpaired (slots : List SlotState) (s : SlotState)
    (h : s.isUnpaired = true) :
    nUnpaired (slots ++ [s]) = nUnpaired slots + 1 := by
  unfold nUnpaired
  rw [List.filter_append]
  rw [List.filter_cons_of_pos h]
  simp

/-- Hund multiplicity monotonicity: adding an unpaired slot raises `M` by one,
  so the system strictly prefers horizontal expansion. -/
theorem multiplicity_append_unpaired (slots : List SlotState) (s : SlotState)
    (h : s.isUnpaired = true) :
    multiplicity (slots ++ [s]) = multiplicity slots + 1 := by
  unfold multiplicity
  rw [nUnpaired_append_unpaired slots s h]

/-- Multiplicity is at least one (the closed shell) and grows with the number
  of unpaired occupants. -/
theorem multiplicity_ge_one (slots : List SlotState) : 1 ≤ multiplicity slots := by
  unfold multiplicity
  omega

end P2CCore
