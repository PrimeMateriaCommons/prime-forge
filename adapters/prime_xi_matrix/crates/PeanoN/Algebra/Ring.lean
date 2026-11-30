import Foundations.PeanoN.Nat
import Foundations.PeanoN.Int
import Foundations.PeanoN.Rat
import Foundations.PeanoN.Algebra.Group

/-!
# Abstract Algebra: Semirings, Rings, and Commutative Rings

Pure Lean 4 core definitions of rings built from Peano arithmetic:
- `Semiring (α : Type)`
- `Ring (α : Type) extends Semiring α`
- `CommRing (α : Type) extends Ring α`

Canonical verified instances from Peano foundations:
- `Semiring Nat`
- `CommRing Int`
- `CommRing Rat`

Satisfies **Phase P6** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Algebra

/-- Semiring: a type with commutative, associative addition with zero,
    associative multiplication with one, distributivity, and zero annihilating multiplication. -/
class Semiring (α : Type) where
  add : α → α → α
  mul : α → α → α
  zero : α
  one : α
  add_assoc : ∀ a b c, add (add a b) c = add a (add b c)
  add_comm : ∀ a b, add a b = add b a
  zero_add : ∀ a, add zero a = a
  add_zero : ∀ a, add a zero = a
  mul_assoc : ∀ a b c, mul (mul a b) c = mul a (mul b c)
  zero_mul : ∀ a, mul zero a = zero
  mul_zero : ∀ a, mul a zero = zero
  one_mul : ∀ a, mul one a = a
  mul_one : ∀ a, mul a one = a
  add_mul : ∀ a b c, mul (add a b) c = add (mul a c) (mul b c)
  mul_add : ∀ a b c, mul a (add b c) = add (mul a b) (mul a c)

/-- Ring: a semiring equipped with additive inverses (`neg`). -/
class Ring (α : Type) extends Semiring α where
  neg : α → α
  add_left_neg : ∀ a, add (neg a) a = zero

/-- Commutative Ring: a ring with commutative multiplication. -/
class CommRing (α : Type) extends Ring α where
  mul_comm : ∀ a b, mul a b = mul b a

/-! ### Canonical Instance: Nat as Semiring -/

instance natSemiring : Semiring Nat where
  add := Nat.add
  mul := Nat.mul
  zero := Nat.zero
  one := Nat.one
  add_assoc := Nat.add_assoc
  add_comm := Nat.add_comm
  zero_add := Nat.zero_add
  add_zero := Nat.add_zero
  mul_assoc := Nat.mul_assoc
  zero_mul := Nat.zero_mul
  mul_zero := Nat.mul_zero
  one_mul := Nat.one_mul
  mul_one := fun a => by rw [Nat.mul_comm, Nat.one_mul]
  add_mul := Nat.add_mul
  mul_add := Nat.mul_add

/-! ### Canonical Instance: Int as CommRing -/

instance intCommRing : CommRing Int where
  add := Int.add
  mul := Int.mul
  zero := Int.zero
  one := Int.one
  add_assoc := Int.add_assoc
  add_comm := Int.add_comm
  zero_add := Int.zero_add
  add_zero := Int.add_zero
  mul_assoc := Int.mul_assoc
  zero_mul := Int.zero_mul
  mul_zero := Int.mul_zero
  one_mul := Int.one_mul
  mul_one := Int.mul_one
  add_mul := Int.add_mul
  mul_add := Int.mul_add
  neg := Int.neg
  add_left_neg := Int.add_left_neg
  mul_comm := Int.mul_comm

/-! ### Canonical Instance: Rat as CommRing -/

theorem rat_zero_mul (q : Rat) : Rat.mul Rat.zero q = Rat.zero := by
  refine Quotient.inductionOn q (fun p => ?_)
  apply Quotient.sound
  change Int.mul (Int.mul Int.zero p.num) Int.one =
         Int.mul Int.zero (Int.mul Int.one p.den)
  rw [Int.zero_mul, Int.zero_mul, Int.zero_mul]

theorem rat_mul_zero (q : Rat) : Rat.mul q Rat.zero = Rat.zero := by
  rw [Rat.mul_comm, rat_zero_mul]

theorem rat_add_mul (a b c : Rat) : Rat.mul (Rat.add a b) c = Rat.add (Rat.mul a c) (Rat.mul b c) := by
  rw [Rat.mul_comm, Rat.mul_add, Rat.mul_comm c a, Rat.mul_comm c b]

instance ratCommRing : CommRing Rat where
  add := Rat.add
  mul := Rat.mul
  zero := Rat.zero
  one := Rat.one
  add_assoc := Rat.add_assoc
  add_comm := Rat.add_comm
  zero_add := Rat.zero_add
  add_zero := Rat.add_zero
  mul_assoc := Rat.mul_assoc
  zero_mul := rat_zero_mul
  mul_zero := rat_mul_zero
  one_mul := Rat.one_mul
  mul_one := Rat.mul_one
  add_mul := rat_add_mul
  mul_add := Rat.mul_add
  neg := Rat.neg
  add_left_neg := Rat.add_left_neg
  mul_comm := Rat.mul_comm

end Algebra

end Foundations.PeanoN
