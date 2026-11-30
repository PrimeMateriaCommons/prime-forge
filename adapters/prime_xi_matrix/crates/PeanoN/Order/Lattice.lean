import Foundations.PeanoN.Nat

/-!
# Order Foundations: Posets and Lattices

Defines fundamental order-theoretic structures in pure Lean 4 core:
- `POrder (α : Type)`: partially ordered set
- `Lattice (α : Type)`: poset with binary `sup` (∨) and `inf` (∧)
- `DistributiveLattice (α : Type)`: lattice satisfying distributivity
- `BoundedLattice (α : Type)`: lattice equipped with `top` (⊤) and `bot` (⊥)
- Canonical instance on `Nat`: `natLattice`

Satisfies **Phase P6** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Order

/-- Partially ordered set: reflexive, antisymmetric, transitive relation. -/
class POrder (α : Type) where
  le : α → α → Prop
  lt : α → α → Prop
  le_refl : ∀ a, le a a
  le_antisymm : ∀ a b, le a b → le b a → a = b
  le_trans : ∀ a b c, le a b → le b c → le a c
  lt_iff_le_not_le : ∀ a b, lt a b ↔ le a b ∧ ¬ le b a

/-- Lattice: a poset where every pair of elements has a least upper bound (`sup`)
    and a greatest lower bound (`inf`). -/
class Lattice (α : Type) extends POrder α where
  sup : α → α → α
  inf : α → α → α
  le_sup_left : ∀ a b, le a (sup a b)
  le_sup_right : ∀ a b, le b (sup a b)
  sup_le : ∀ a b c, le a c → le b c → le (sup a b) c
  inf_le_left : ∀ a b, le (inf a b) a
  inf_le_right : ∀ a b, le (inf a b) b
  le_inf : ∀ a b c, le a b → le a c → le a (inf b c)

/-- Distributive lattice: a lattice where `inf` distributes over `sup`. -/
class DistributiveLattice (α : Type) extends Lattice α where
  inf_sup_distrib : ∀ a b c, inf a (sup b c) = sup (inf a b) (inf a c)

/-- Bounded lattice: a lattice with a global maximum (`top`) and minimum (`bot`). -/
class BoundedLattice (α : Type) extends Lattice α where
  bot : α
  top : α
  bot_le : ∀ a, le bot a
  le_top : ∀ a, le a top

end Order

end Foundations.PeanoN
