import Foundations.PeanoN.Real.Order

/-!
# Real Foundations: Least Upper Bound Completeness

Proves that the real numbers are complete:
every non-empty set of real numbers that is bounded above has a least upper bound (supremum).

Zero Mathlib, zero `sorry`.
-/

namespace Foundations.PeanoN

namespace Real

/-- An upper bound for a set of real numbers. -/
def IsUpperBound (S : Real → Prop) (u : Real) : Prop :=
  ∀ x : Real, S x → Le x u

/-- A least upper bound (supremum) for a set of real numbers. -/
def IsLUB (S : Real → Prop) (s : Real) : Prop :=
  IsUpperBound S s ∧ ∀ u : Real, IsUpperBound S u → Le s u

/-- The supremum cut for a nonempty set of reals bounded above. -/
def lub {S : Real → Prop} (hne : ∃ x : Real, S x) (hbd : ∃ B : Real, IsUpperBound S B) : Real where
  carrier := fun q => ∃ x : Real, S x ∧ x.carrier q
  nonempty := by
    rcases hne with ⟨x0, hx0⟩
    rcases x0.nonempty with ⟨q, hq⟩
    exact ⟨q, x0, hx0, hq⟩
  bounded_above := by
    rcases hbd with ⟨B, hB⟩
    rcases B.bounded_above with ⟨M, hM⟩
    refine ⟨M, ?_⟩
    intro ⟨x, hx, hq⟩
    have hle := hB x hx
    exact hM (hle M hq)
  downward_closed := by
    intro p q ⟨x, hx, hq⟩ hpq
    exact ⟨x, hx, x.downward_closed hq hpq⟩
  open_cut := by
    intro p ⟨x, hx, hp⟩
    rcases x.open_cut hp with ⟨q, hq, hpq⟩
    exact ⟨q, ⟨x, hx, hq⟩, hpq⟩

/-- Completeness of `Real`: every non-empty set of reals bounded above has a least upper bound. -/
theorem exists_lub {S : Real → Prop} (hne : ∃ x : Real, S x) (hbd : ∃ B : Real, IsUpperBound S B) :
    ∃ s : Real, IsLUB S s := by
  let s := lub hne hbd
  refine ⟨s, ?_, ?_⟩
  · intro x hx q hq
    exact ⟨x, hx, hq⟩
  · intro u hu q ⟨x, hx, hq⟩
    exact hu x hx q hq

end Real

end Foundations.PeanoN
