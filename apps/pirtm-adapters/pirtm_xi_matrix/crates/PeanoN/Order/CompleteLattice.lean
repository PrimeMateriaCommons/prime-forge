import Foundations.PeanoN.Order.Lattice

/-!
# Order Foundations: Complete Lattices

Defines complete lattices in pure Lean 4 core:
- `CompleteLattice (α : Type)`: lattice where every subset/predicate has an infimum and supremum
- Canonical constructive instance: `propCompleteLattice : CompleteLattice Prop`

Satisfies **Phase P6** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Order

/-- Complete lattice: a lattice where every subset (represented as a predicate `s : α → Prop`)
    possesses a supremum (`sSup`) and an infimum (`sInf`). -/
class CompleteLattice (α : Type) extends BoundedLattice α where
  sSup : (α → Prop) → α
  sInf : (α → Prop) → α
  le_sSup : ∀ (s : α → Prop) (a : α), s a → le a (sSup s)
  sSup_le : ∀ (s : α → Prop) (a : α), (∀ b, s b → le b a) → le (sSup s) a
  sInf_le : ∀ (s : α → Prop) (a : α), s a → le (sInf s) a
  le_sInf : ∀ (s : α → Prop) (a : α), (∀ b, s b → le a b) → le a (sInf s)

namespace CompleteLattice

/-- In any complete lattice, the supremum of the empty predicate is `bot`. -/
theorem sSup_empty {α : Type} [cl : CompleteLattice α] :
    cl.sSup (fun _ => False) = cl.bot := by
  apply cl.le_antisymm
  · apply cl.sSup_le
    intro b hb
    cases hb
  · exact cl.bot_le _

/-- In any complete lattice, the infimum of the empty predicate is `top`. -/
theorem sInf_empty {α : Type} [cl : CompleteLattice α] :
    cl.sInf (fun _ => False) = cl.top := by
  apply cl.le_antisymm
  · exact cl.le_top _
  · apply cl.le_sInf
    intro b hb
    cases hb

/-- Canonical constructive instance of `CompleteLattice` on `Prop`. -/
instance propCompleteLattice : CompleteLattice Prop where
  le P Q := P → Q
  lt P Q := (P → Q) ∧ ¬ (Q → P)
  le_refl _ := id
  le_antisymm _ _ h1 h2 := propext ⟨h1, h2⟩
  le_trans _ _ _ h1 h2 := fun p => h2 (h1 p)
  lt_iff_le_not_le _ _ := Iff.rfl
  sup P Q := P ∨ Q
  inf P Q := P ∧ Q
  le_sup_left _ _ := Or.inl
  le_sup_right _ _ := Or.inr
  sup_le _ _ _ h1 h2 := fun h => match h with | Or.inl p => h1 p | Or.inr q => h2 q
  inf_le_left _ _ := fun ⟨p, _⟩ => p
  inf_le_right _ _ := fun ⟨_, q⟩ => q
  le_inf _ _ _ h1 h2 := fun p => ⟨h1 p, h2 p⟩
  bot := False
  top := True
  bot_le _ := False.elim
  le_top _ := fun _ => trivial
  sSup s := ∃ P, s P ∧ P
  sInf s := ∀ P, s P → P
  le_sSup _ P hs := fun p => ⟨P, hs, p⟩
  sSup_le _ _ h := fun ⟨Q, hQ, q⟩ => h Q hQ q
  sInf_le _ P hs := fun h => h P hs
  le_sInf _ _ h := fun p Q hQ => h Q hQ p

end CompleteLattice

end Order

end Foundations.PeanoN
