import PIRTM.Core.Types

namespace PIRTM.Invariants

open PIRTM.Core

structure WitnessSpace where
  tag : String
  payload : String
  deriving Repr, DecidableEq

structure TypeSpace where
  expr : PirtmExpr
  deriving Repr

def witnessToType (w : WitnessSpace) : TypeSpace :=
  { expr := .binaryOp .pair (.freeVar w.tag 0) (.freeVar w.payload 0) }

theorem witnessToType_injective : Function.Injective witnessToType := by
  intro w1 w2 h
  cases w1 with
  | mk tag1 payload1 =>
      cases w2 with
      | mk tag2 payload2 =>
          simp [witnessToType] at h
          cases h.1
          cases h.2
          rfl

def WitnessTypeImage := { t : TypeSpace // ∃ w, witnessToType w = t }

def witnessToTypeImage (w : WitnessSpace) : WitnessTypeImage :=
  ⟨witnessToType w, ⟨w, rfl⟩⟩

def Bijective {α β : Type} (f : α → β) : Prop :=
  Function.Injective f ∧ ∀ y, ∃ x, f x = y

theorem pirtm_witness_bijection :
    Bijective witnessToTypeImage := by
  constructor
  · intro w1 w2 h
    apply witnessToType_injective
    exact congrArg Subtype.val h
  · intro t
    rcases t with ⟨t, ⟨w, hw⟩⟩
    refine ⟨w, ?_⟩
    exact Subtype.ext hw

end PIRTM.Invariants
