/-!
  # D7 — DCGF Constraint Taxonomy and Gate S Status Lattice (ADR-0171)

  The Distributed Constraint Governance Framework assigns every constraint a
  severity in a five-element total order. Profile imports combine severities by
  the lattice join `max(s₁,s₂)`, so an import can only *raise* severity — it can
  never lower it. This is the Gate S lax-functor guarantee: importing constraints
  is monotone with respect to the severity order.

  Zero-mathlib, `sorry`-free.
-/

namespace P2CCore

/-- The five DCGF severity levels, ordered `info < notice < warning < error < critical`. -/
inductive Status where
  | info | notice | warning | error | critical
  deriving DecidableEq, Repr

/-- The ordinal ranking that makes the severity order explicit. -/
def Status.rank : Status → Nat
  | .info => 0 | .notice => 1 | .warning => 2 | .error => 3 | .critical => 4

/-- Ranks are injective: equal ranks name the same severity. -/
theorem Status.rank_inj {a b : Status} (h : a.rank = b.rank) : a = b := by
  cases a <;> cases b <;> simp_all [Status.rank]

/-- The lattice join `max(s₁,s₂)`; ties resolve to the first operand. -/
def statusJoin (a b : Status) : Status :=
  if a.rank ≤ b.rank then b else a

/-- The join's rank is the numeric maximum of the operand ranks. -/
theorem statusJoin_rank (a b : Status) : (statusJoin a b).rank = max a.rank b.rank := by
  unfold statusJoin
  by_cases h : a.rank ≤ b.rank
  · rw [ite_eq_left h]; exact (Nat.max_eq_right h).symm
  · rw [ite_eq_right h]
    have h' : b.rank ≤ a.rank := by omega
    exact (Nat.max_eq_left h').symm

/-- The join is an upper bound of its first argument. -/
theorem status_join_left (a b : Status) : a.rank ≤ (statusJoin a b).rank := by
  rw [statusJoin_rank]; exact Nat.le_max_left _ _

/-- The join is an upper bound of its second argument. -/
theorem status_join_right (a b : Status) : b.rank ≤ (statusJoin a b).rank := by
  rw [statusJoin_rank]; exact Nat.le_max_right _ _

/-- The join is the *least* upper bound. -/
theorem status_join_least {a b c : Status} (ha : a.rank ≤ c.rank) (hb : b.rank ≤ c.rank) :
    (statusJoin a b).rank ≤ c.rank := by
  rw [statusJoin_rank]; exact Nat.max_le.mpr ⟨ha, hb⟩

/-- The join is commutative (up to rank). -/
theorem statusJoin_comm (a b : Status) : (statusJoin a b).rank = (statusJoin b a).rank := by
  rw [statusJoin_rank, statusJoin_rank, Nat.max_comm]

/-- The join is idempotent. -/
theorem statusJoin_idempotent (a : Status) : statusJoin a a = a := by
  unfold statusJoin
  rw [ite_eq_left (Nat.le_refl _)]

/-- The join is monotone in its first argument. -/
theorem statusJoin_mono_left {a a' b : Status} (h : a.rank ≤ a'.rank) :
    (statusJoin a b).rank ≤ (statusJoin a' b).rank := by
  rw [statusJoin_rank, statusJoin_rank]
  exact Nat.max_le.mpr ⟨Nat.le_trans h (Nat.le_max_left _ _), Nat.le_max_right _ _⟩

/-- The join is monotone in its second argument. -/
theorem statusJoin_mono_right {a b b' : Status} (h : b.rank ≤ b'.rank) :
    (statusJoin a b).rank ≤ (statusJoin a b').rank := by
  rw [statusJoin_rank, statusJoin_rank]
  exact Nat.max_le.mpr ⟨Nat.le_max_left _ _, Nat.le_trans h (Nat.le_max_right _ _)⟩

/-- Absorbing on the right: joining with a no-more-severe status is the identity. -/
theorem statusJoin_eq_left_of_le {a b : Status} (h : b.rank ≤ a.rank) :
    statusJoin a b = a := by
  unfold statusJoin
  by_cases hab : a.rank ≤ b.rank
  · have heq : a.rank = b.rank := Nat.le_antisymm hab h
    rw [ite_eq_left hab]
    exact (Status.rank_inj heq).symm
  · rw [ite_eq_right hab]

/-- The eleven DCGF constraint codes C01–C11. -/
inductive ConstraintCode where
  | C01 | C02 | C03 | C04 | C05 | C06 | C07 | C08 | C09 | C10 | C11
  deriving DecidableEq, Repr

/-- The complete code enumeration. -/
def ConstraintCode.all : List ConstraintCode :=
  [C01, C02, C03, C04, C05, C06, C07, C08, C09, C10, C11]

/-- The taxonomy is exhaustive: every code appears in `all`. -/
theorem ConstraintCode.all_complete (c : ConstraintCode) : c ∈ ConstraintCode.all := by
  cases c <;> simp [ConstraintCode.all]

/-- A constraint pairs a DCGF code with a severity. -/
structure Constraint where
  code : ConstraintCode
  status : Status
  deriving Repr

/-- Gate S import: merge an imported constraint into a base constraint,
  joining severities. The base *code* is retained; only severity can move. -/
def mergeConstraint (base imported : Constraint) : Constraint :=
  { code := base.code, status := statusJoin base.status imported.status }

/-- **Gate S monotonicity**: an import never lowers the base severity. -/
theorem import_never_lowers_severity (base imported : Constraint) :
    base.status.rank ≤ (mergeConstraint base imported).status.rank := by
  dsimp [mergeConstraint]
  exact status_join_left base.status imported.status

/-- An import is at least as severe as the imported constraint. -/
theorem import_ge_imported (base imported : Constraint) :
    imported.status.rank ≤ (mergeConstraint base imported).status.rank := by
  dsimp [mergeConstraint]
  exact status_join_right base.status imported.status

/-- Severity is monotone along an import chain. -/
theorem import_chain_monotone (c i1 i2 : Constraint) :
    c.status.rank ≤ (mergeConstraint (mergeConstraint c i1) i2).status.rank :=
  Nat.le_trans (import_never_lowers_severity c i1)
    (import_never_lowers_severity (mergeConstraint c i1) i2)

/-- Re-importing the same profile is idempotent: severity does not ratchet. -/
theorem import_idempotent (base imported : Constraint) :
    (mergeConstraint (mergeConstraint base imported) imported).status
      = (mergeConstraint base imported).status := by
  dsimp [mergeConstraint]
  rw [statusJoin_eq_left_of_le (status_join_right base.status imported.status)]

end P2CCore
