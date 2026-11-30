import Foundations.PeanoN.Real.DedekindCut

/-!
# Real Foundations: Order Structure

Defines the non-strict and strict ordering on `Real` (Dedekind cuts),
and establishes reflexivity, transitivity, antisymmetry, and irreflexivity.

Zero Mathlib, zero `sorry`.
-/

namespace Foundations.PeanoN

namespace Real

/-- Non-strict order on `Real`: inclusion of Dedekind cuts. -/
def Le (x y : Real) : Prop := ∀ q : Rat, x.carrier q → y.carrier q

/-- Strict order on `Real`: strict inclusion of Dedekind cuts. -/
def Lt (x y : Real) : Prop := ∃ q : Rat, y.carrier q ∧ ¬ x.carrier q

/-- Reflexivity of `≤` on `Real`. -/
theorem le_refl (x : Real) : Le x x := fun _ h => h

/-- Transitivity of `≤` on `Real`. -/
theorem le_trans {x y z : Real} (h1 : Le x y) (h2 : Le y z) : Le x z :=
  fun q hq => h2 q (h1 q hq)

/-- Antisymmetry of `≤` on `Real`. -/
theorem le_antisymm {x y : Real} (h1 : Le x y) (h2 : Le y x) : x = y :=
  cut_ext (fun q => ⟨h1 q, h2 q⟩)

/-- Irreflexivity of `<` on `Real`. -/
theorem lt_irrefl (x : Real) : ¬ Lt x x := by
  intro ⟨q, hq, hnq⟩
  exact hnq hq

end Real

end Foundations.PeanoN
