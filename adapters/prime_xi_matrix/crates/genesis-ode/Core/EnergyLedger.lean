namespace P2CCore

/--
  Pure Lean 4 Core Module for ADR-065 Period-0 Energy Ledger Schema.
  Zero-Mathlib compliant. Axiom-clean.

  Formally models separated energy ledgers:
  E = V_pair - V_nuc.
  Ground state minimizes E at fixed N, D, P.
--/

structure EnergyState where
  vPair : Nat
  vNuc : Nat
  deriving Repr, DecidableEq

def calculateTotalEnergy (st : EnergyState) : Int :=
  (st.vPair : Int) - (st.vNuc : Int)

theorem energy_decreases_with_increasing_nuc_attraction (vP vN1 vN2 : Nat) (h : vN1 ≤ vN2) :
    calculateTotalEnergy ⟨vP, vN2⟩ ≤ calculateTotalEnergy ⟨vP, vN1⟩ := by
  dsimp [calculateTotalEnergy]
  omega

def isGroundState (stBest stOther : EnergyState) : Bool :=
  calculateTotalEnergy stBest ≤ calculateTotalEnergy stOther

theorem ground_state_minimizes_energy (stBest stOther : EnergyState) (h : calculateTotalEnergy stBest ≤ calculateTotalEnergy stOther) :
    isGroundState stBest stOther = true := by
  dsimp [isGroundState]
  exact decide_eq_true h

/-!
  ## D3 — Energy Ledger Bounds and Ground-State Commitment

  The ledger `E = V_pair − V_nuc` is bounded by its nonnegative components, and
  a ledger update is admissible only when it does not raise `E`. Together these
  discharge the fail-closed "no negative-ledger commit" guard.
-/

/-- Friction (`V_pair`, repulsive) ledger is nonnegative. -/
theorem friction_nonneg (st : EnergyState) : 0 ≤ st.vPair := Nat.zero_le _

/-- Attraction (`V_nuc`, binding) ledger is nonnegative. -/
theorem attraction_nonneg (st : EnergyState) : 0 ≤ st.vNuc := Nat.zero_le _

/-- Total energy never exceeds the friction ledger: `E ≤ V_pair`. -/
theorem energy_le_friction (st : EnergyState) :
    calculateTotalEnergy st ≤ (st.vPair : Int) := by
  dsimp [calculateTotalEnergy]
  omega

/-- Total energy is bounded below by the negated attraction ledger. -/
theorem energy_ge_neg_attraction (st : EnergyState) :
    -(st.vNuc : Int) ≤ calculateTotalEnergy st := by
  dsimp [calculateTotalEnergy]
  omega

/-- The lowest energy the attraction ledger can supply. -/
def energyFloor (st : EnergyState) : Int := -(st.vNuc : Int)

/-- A ledger can never fall below its floor. -/
theorem ledger_never_below_floor (st : EnergyState) :
    energyFloor st ≤ calculateTotalEnergy st :=
  energy_ge_neg_attraction st

/-- Energy vanishes exactly at friction–attraction balance. -/
theorem energy_zero_iff_balanced (st : EnergyState) :
    calculateTotalEnergy st = 0 ↔ st.vPair = st.vNuc := by
  constructor
  · intro h
    apply Int.ofNat_inj.mp
    dsimp [calculateTotalEnergy] at h
    omega
  · intro h
    dsimp [calculateTotalEnergy]
    rw [h]
    simp

/-- Energy order is transitive, so ground-state comparison is a preorder. -/
theorem energy_le_trans (a b c : EnergyState)
    (hab : calculateTotalEnergy a ≤ calculateTotalEnergy b)
    (hbc : calculateTotalEnergy b ≤ calculateTotalEnergy c) :
    calculateTotalEnergy a ≤ calculateTotalEnergy c :=
  Int.le_trans hab hbc

/-- Equal-energy states are interchangeable grounds (uniqueness up to value). -/
theorem energy_le_antisymm (a b : EnergyState)
    (hab : calculateTotalEnergy a ≤ calculateTotalEnergy b)
    (hba : calculateTotalEnergy b ≤ calculateTotalEnergy a) :
    calculateTotalEnergy a = calculateTotalEnergy b :=
  Int.le_antisymm hab hba

/-- The commit guard: an update is admissible only if it does not raise total
  energy, i.e. the state does not move away from the ground state. -/
def admitsUpdate (current candidate : EnergyState) : Bool :=
  decide (calculateTotalEnergy candidate ≤ calculateTotalEnergy current)

/-- Soundness of the commit guard: admission implies non-increasing energy. -/
theorem admitsUpdate_sound (current candidate : EnergyState)
    (h : admitsUpdate current candidate = true) :
    calculateTotalEnergy candidate ≤ calculateTotalEnergy current := by
  dsimp [admitsUpdate] at h
  exact of_decide_eq_true h

/-- A committed state can never sit below the ledger floor. -/
theorem committed_never_below_floor (current candidate : EnergyState)
    (_h : admitsUpdate current candidate = true) :
    energyFloor candidate ≤ calculateTotalEnergy candidate :=
  ledger_never_below_floor candidate

end P2CCore
