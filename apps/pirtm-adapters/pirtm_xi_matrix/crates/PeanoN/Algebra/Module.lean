import Foundations.PeanoN.Algebra.Ring
import Foundations.PeanoN.Algebra.Group

set_option warn.classDefReducibility false

/-!
# Abstract Algebra: Modules

Pure Lean 4 core definitions of modules over a semiring:
- `Module (R : Type) (M : Type) [Semiring R] [AddAbelianGroup M]`
- Module scalar action axioms: `smul_add`, `add_smul`, `mul_smul`, `one_smul`, `zero_smul`, `smul_zero`
- Canonical self-module construction: any commutative ring is a module over itself

Satisfies **Phase P6** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Algebra

/-- Module: an abelian additive group `M` equipped with a scalar action
    from a semiring `R` satisfying linearity and associativity. -/
class Module (R : Type) (M : Type) [Semiring R] [AddAbelianGroup M] where
  smul : R → M → M
  smul_add : ∀ (r : R) (x y : M), smul r (AddSemigroup.add x y) = AddSemigroup.add (smul r x) (smul r y)
  add_smul : ∀ (r s : R) (x : M), smul (Semiring.add r s) x = AddSemigroup.add (smul r x) (smul s x)
  mul_smul : ∀ (r s : R) (x : M), smul (Semiring.mul r s) x = smul r (smul s x)
  one_smul : ∀ (x : M), smul Semiring.one x = x
  zero_smul : ∀ (x : M), smul Semiring.zero x = AddMonoid.zero
  smul_zero : ∀ (r : R), smul r AddMonoid.zero = AddMonoid.zero

namespace Module

/-- Any commutative ring `R` acts as a canonical module on itself via its own multiplication. -/
def ofRingSelf (R : Type) [cr : CommRing R] [ag : AddAbelianGroup R]
    (h_add : ∀ a b, cr.add a b = ag.add a b)
    (h_zero : cr.zero = ag.zero) : Module R R where
  smul := cr.mul
  smul_add r x y := by
    rw [← h_add, cr.mul_add, h_add]
  add_smul r s x := by
    rw [← h_add, cr.add_mul, h_add]
  mul_smul r s x := cr.mul_assoc r s x
  one_smul x := cr.one_mul x
  zero_smul x := by
    rw [cr.zero_mul, h_zero]
  smul_zero r := by
    rw [← h_zero, cr.mul_zero, h_zero]

end Module

end Algebra

end Foundations.PeanoN
