import Foundations.PeanoN.Nat
import Foundations.PeanoN.Int
import Foundations.PeanoN.Rat

/-!
# Abstract Algebra: Groups and Monoids

Pure Lean 4 core definitions of groups and monoids built from Peano arithmetic:
- Multiplicative: `Semigroup`, `Monoid`, `Group`, `AbelianGroup`
- Additive: `AddSemigroup`, `AddMonoid`, `AddGroup`, `AddAbelianGroup`

Canonical verified instances from Peano foundations:
- `AddMonoid Nat`
- `AddAbelianGroup Int`
- `AddAbelianGroup Rat`

Satisfies **Phase P6** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Algebra

/-! ### Multiplicative Hierarchy -/

class Semigroup (α : Type) where
  mul : α → α → α
  mul_assoc : ∀ a b c, mul (mul a b) c = mul a (mul b c)

class Monoid (α : Type) extends Semigroup α where
  one : α
  one_mul : ∀ a, mul one a = a
  mul_one : ∀ a, mul a one = a

class Group (α : Type) extends Monoid α where
  inv : α → α
  mul_left_inv : ∀ a, mul (inv a) a = one
  mul_right_inv : ∀ a, mul a (inv a) = one

class AbelianGroup (α : Type) extends Group α where
  mul_comm : ∀ a b, mul a b = mul b a

/-! ### Additive Hierarchy -/

class AddSemigroup (α : Type) where
  add : α → α → α
  add_assoc : ∀ a b c, add (add a b) c = add a (add b c)

class AddMonoid (α : Type) extends AddSemigroup α where
  zero : α
  zero_add : ∀ a, add zero a = a
  add_zero : ∀ a, add a zero = a

class AddGroup (α : Type) extends AddMonoid α where
  neg : α → α
  add_left_neg : ∀ a, add (neg a) a = zero
  add_right_neg : ∀ a, add a (neg a) = zero

class AddAbelianGroup (α : Type) extends AddGroup α where
  add_comm : ∀ a b, add a b = add b a

/-! ### Canonical Instances from Peano -/

instance natAddMonoid : AddMonoid Nat where
  add := Nat.add
  add_assoc := Nat.add_assoc
  zero := Nat.zero
  zero_add := Nat.zero_add
  add_zero := Nat.add_zero

instance intAddAbelianGroup : AddAbelianGroup Int where
  add := Int.add
  add_assoc := Int.add_assoc
  zero := Int.zero
  zero_add := Int.zero_add
  add_zero := Int.add_zero
  neg := Int.neg
  add_left_neg := Int.add_left_neg
  add_right_neg := Int.add_right_neg
  add_comm := Int.add_comm

instance ratAddAbelianGroup : AddAbelianGroup Rat where
  add := Rat.add
  add_assoc := Rat.add_assoc
  zero := Rat.zero
  zero_add := Rat.zero_add
  add_zero := Rat.add_zero
  neg := Rat.neg
  add_left_neg := Rat.add_left_neg
  add_right_neg := by
    intro a
    rw [Rat.add_comm]
    exact Rat.add_left_neg a
  add_comm := Rat.add_comm

end Algebra

end Foundations.PeanoN
