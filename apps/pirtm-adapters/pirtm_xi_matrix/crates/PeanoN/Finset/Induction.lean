import Foundations.PeanoN.Finset.Basic

/-!
# Finset Foundations: Induction Principles

Establishes structural induction for constructive finite sets:
- `Finset.induction_on`: prove `P(s)` by establishing `P(∅)` and `P(s) → P(insert a s)` for `a ∉ s`.
- Derived induction principles for finite properties.

Satisfies **Phase P5** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Finset

variable {α : Type}

/-- Structural induction on finite sets:
    To prove a property `P` for all finite sets, it suffices to prove it for the empty set `∅`,
    and that `P(s)` implies `P(insert a s)` for any element `a ∉ s`. -/
@[elab_as_elim]
theorem induction_on [DecidableEq α] {P : Finset α → Prop} (s : Finset α)
    (h0 : P empty)
    (hstep : ∀ (a : α) (s : Finset α), a ∉ s → P s → P (insert a s)) : P s := by
  rcases s with ⟨l, hl⟩
  induction l with
  | nil => exact h0
  | cons a xs ih =>
    rw [List.nodup_cons] at hl
    rcases hl with ⟨ha_not_mem, hxs_nodup⟩
    have ih_P := ih hxs_nodup
    let s' : Finset α := ⟨xs, hxs_nodup⟩
    have ha_not_s' : a ∉ s' := ha_not_mem
    have h_ins := hstep a s' ha_not_s' ih_P
    dsimp [insert] at h_ins
    split at h_ins
    · contradiction
    · exact h_ins

end Finset

end Foundations.PeanoN
