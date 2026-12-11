import Foundations.PeanoN.Rat

/-!
# Real Foundations: Dedekind Cuts over ℚ

Constructs the real numbers as Dedekind cuts (lower cuts) of rational numbers.
A Dedekind cut is a non-empty, proper, downward-closed, and open subset of `Rat`.

Zero Mathlib, zero `sorry`.
-/

namespace Foundations.PeanoN

namespace Real

/-- A Dedekind cut on `Rat` representing a real number (the lower cut). -/
structure DedekindCut where
  carrier : Rat → Prop
  nonempty : ∃ q : Rat, carrier q
  bounded_above : ∃ M : Rat, ¬ carrier M
  downward_closed : ∀ {p q : Rat}, carrier q → Rat.Lt p q → carrier p
  open_cut : ∀ {p : Rat}, carrier p → ∃ q : Rat, carrier q ∧ Rat.Lt p q

/-- The type of real numbers. -/
def Real := DedekindCut

/-- Cut extensionality: two Dedekind cuts are equal iff their carriers agree on all rationals. -/
theorem cut_ext {x y : Real} (h : ∀ q : Rat, x.carrier q ↔ y.carrier q) : x = y := by
  have hc : x.carrier = y.carrier := funext (fun q => propext (h q))
  cases x; cases y
  congr

/-- Embedding of a rational number as a Dedekind cut: `{ q : Rat | q < r }`. -/
def ofRat (r : Rat) : Real where
  carrier := fun q => Rat.Lt q r
  nonempty := by
    rcases Rat.exists_lt r with ⟨q, hq⟩
    exact ⟨q, hq⟩
  bounded_above := by
    exact ⟨r, Rat.lt_irrefl r⟩
  downward_closed := by
    intro p q hq hpq
    exact Rat.lt_trans hpq hq
  open_cut := by
    intro p hp
    rcases Rat.rat_dense hp with ⟨m, hpm, hmr⟩
    exact ⟨m, hmr, hpm⟩

/-- Embedding of natural numbers into `Real`. -/
def ofNat (n : Nat) : Real := ofRat (Rat.ofNat n)

/-- The real number zero. -/
def zero : Real := ofRat Rat.zero

/-- The real number one. -/
def one : Real := ofRat Rat.one

end Real

end Foundations.PeanoN
