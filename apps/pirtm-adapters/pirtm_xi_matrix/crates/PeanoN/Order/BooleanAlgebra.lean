import Foundations.PeanoN.Order.Lattice

/-!
# Order Foundations: Boolean Algebras

Defines Boolean algebras in pure Lean 4 core:
- `BooleanAlgebra (α : Type)`: bounded distributive lattice with complementation
- Complement properties: `inf_compl_self`, `sup_compl_self`, `compl_bot`

Satisfies **Phase P6** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Order

/-- Boolean algebra: a bounded distributive lattice equipped with a complement operation `compl`
    satisfying the law of excluded middle (`sup a (compl a) = top`) and
    the law of non-contradiction (`inf a (compl a) = bot`). -/
class BooleanAlgebra (α : Type) extends BoundedLattice α, DistributiveLattice α where
  compl : α → α
  inf_compl_self : ∀ a, inf a (compl a) = bot
  sup_compl_self : ∀ a, sup a (compl a) = top

namespace BooleanAlgebra

/-- The complement of `bot` is `top`. -/
theorem compl_bot {α : Type} [ba : BooleanAlgebra α] :
    ba.compl ba.bot = ba.top := by
  have h1 : ba.sup ba.bot (ba.compl ba.bot) = ba.top := ba.sup_compl_self ba.bot
  have h3 : ba.sup ba.bot (ba.compl ba.bot) = ba.compl ba.bot := by
    apply ba.le_antisymm
    · apply ba.sup_le
      · exact ba.bot_le _
      · exact ba.le_refl _
    · exact ba.le_sup_right ba.bot (ba.compl ba.bot)
  rw [← h1, h3]

end BooleanAlgebra

end Order

end Foundations.PeanoN
