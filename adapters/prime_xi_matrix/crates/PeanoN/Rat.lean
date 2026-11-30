import Foundations.PeanoN.Int

/-!
# PeanoN: Construction of Rationals (ℚ) as Fraction Field of ℤ

Fulfills Phase P2 of ADR-PEANO-001 (Pure Foundations from Peano Axioms).
Constructs the rational numbers constructively as the field of fractions
of integers `(Int × { d : Int // d ≠ 0 }) / ~` where
`(n1, d1) ~ (n2, d2) ↔ n1 * d2 = n2 * d1`.

Zero Mathlib, zero sorry, zero undeclared axioms.

## Contents
- `PreRat`: Pairs `(num, den)` with non-zero denominator.
- `Rel`: Equivalence relation via cross-multiplication.
- Equivalence relation proofs (refl, symm, trans).
- `Rat`: The quotient type `PreRat / ~`.
- Arithmetic: `zero`, `one`, `ofNat`, `ofInt`, `neg`, `inv`, `add`, `sub`, `mul`, `div`.
- Field laws: associativity, commutativity, identities, inverses, distributivity.
- `Rat.field`: Complete constructive `Field Rat` instance fulfilling the Phase P2 gate.
-/

set_option autoImplicit false
set_option relaxedAutoImplicit false
set_option linter.deprecated false
set_option warn.classDefReducibility false

open scoped Classical

namespace Foundations.PeanoN

namespace Rat

open Foundations.PeanoN.Int

theorem one_ne_zero : Int.one ≠ Int.zero := by
  intro h
  have h_sound : Int.Rel (Nat.one, Nat.zero) (Nat.zero, Nat.zero) := Quotient.exact h
  change Nat.add Nat.one Nat.zero = Nat.add Nat.zero Nat.zero at h_sound
  rw [Nat.add_zero, Nat.zero_add] at h_sound
  exact Nat.zero_ne_succ Nat.zero h_sound.symm

/-- A pre-rational is a pair of integers `(num, den)` with `den ≠ 0`. -/
structure PreRat where
  num : Int
  den : Int
  den_nz : den ≠ Int.zero

/-- Equivalence relation: `p1 ~ p2 ↔ p1.num * p2.den = p2.num * p1.den`. -/
def Rel (p1 p2 : PreRat) : Prop :=
  Int.mul p1.num p2.den = Int.mul p2.num p1.den

theorem rel_refl (p : PreRat) : Rel p p := rfl

theorem rel_symm {p1 p2 : PreRat} (h : Rel p1 p2) : Rel p2 p1 := h.symm

theorem rel_trans {p1 p2 p3 : PreRat} (h1 : Rel p1 p2) (h2 : Rel p2 p3) : Rel p1 p3 := by
  change Int.mul p1.num p2.den = Int.mul p2.num p1.den at h1
  change Int.mul p2.num p3.den = Int.mul p3.num p2.den at h2
  show Int.mul p1.num p3.den = Int.mul p3.num p1.den
  have h_prod : Int.mul (Int.mul p1.num p3.den) p2.den =
                Int.mul (Int.mul p3.num p1.den) p2.den := by
    calc
      Int.mul (Int.mul p1.num p3.den) p2.den
        = Int.mul (Int.mul p1.num p2.den) p3.den := by
            rw [Int.mul_assoc, Int.mul_comm p3.den, ← Int.mul_assoc]
      _ = Int.mul (Int.mul p2.num p1.den) p3.den := by rw [h1]
      _ = Int.mul (Int.mul p2.num p3.den) p1.den := by
            rw [Int.mul_assoc, Int.mul_comm p1.den, ← Int.mul_assoc]
      _ = Int.mul (Int.mul p3.num p2.den) p1.den := by rw [h2]
      _ = Int.mul (Int.mul p3.num p1.den) p2.den := by
            rw [Int.mul_assoc, Int.mul_comm p2.den, ← Int.mul_assoc]
  exact Int.mul_cancel_right p2.den_nz h_prod

instance ratSetoid : Setoid PreRat where
  r := Rel
  iseqv := {
    refl := rel_refl
    symm := rel_symm
    trans := rel_trans
  }

end Rat

/-- The rational numbers, defined constructively as the fraction field of `Int`. -/
def Rat := Quotient Rat.ratSetoid

namespace Rat

open Foundations.PeanoN.Int

/-- Canonical projection into `Rat`. -/
def mk (n d : Int) (h : d ≠ Int.zero) : Rat :=
  Quotient.mk Rat.ratSetoid ⟨n, d, h⟩

/-- Zero rational: `0 / 1`. -/
def zero : Rat := mk Int.zero Int.one one_ne_zero

/-- One rational: `1 / 1`. -/
def one : Rat := mk Int.one Int.one one_ne_zero

/-- Natural embedding into rationals: `n ↦ (n - 0) / 1`. -/
def ofNat (n : Nat) : Rat := mk (Int.ofNat n) Int.one one_ne_zero

/-- Integer embedding into rationals: `z ↦ z / 1`. -/
def ofInt (z : Int) : Rat := mk z Int.one one_ne_zero

/-- Zero is not equal to one. -/
theorem zero_ne_one : zero ≠ one := by
  intro h
  have h_sound : Rel ⟨Int.zero, Int.one, one_ne_zero⟩ ⟨Int.one, Int.one, one_ne_zero⟩ :=
    Quotient.exact h
  change Int.mul Int.zero Int.one = Int.mul Int.one Int.one at h_sound
  rw [Int.zero_mul, Int.one_mul] at h_sound
  exact one_ne_zero h_sound.symm

/-- Raw pre-rational addition: `n1/d1 + n2/d2 = (n1*d2 + n2*d1) / (d1*d2)`. -/
def addPre (p1 p2 : PreRat) : PreRat :=
  ⟨Int.add (Int.mul p1.num p2.den) (Int.mul p2.num p1.den),
   Int.mul p1.den p2.den,
   Int.mul_ne_zero p1.den_nz p2.den_nz⟩

theorem addPre_comm (p1 p2 : PreRat) : Rel (addPre p1 p2) (addPre p2 p1) := by
  change Int.mul (Int.add (Int.mul p1.num p2.den) (Int.mul p2.num p1.den)) (Int.mul p2.den p1.den) =
         Int.mul (Int.add (Int.mul p2.num p1.den) (Int.mul p1.num p2.den)) (Int.mul p1.den p2.den)
  rw [Int.add_comm (Int.mul p1.num p2.den) (Int.mul p2.num p1.den),
      Int.mul_comm p2.den p1.den]

theorem rel_addPre_left {p1 p2 : PreRat} (h : Rel p1 p2) (q : PreRat) :
    Rel (addPre p1 q) (addPre p2 q) := by
  change Int.mul p1.num p2.den = Int.mul p2.num p1.den at h
  change Int.mul (Int.add (Int.mul p1.num q.den) (Int.mul q.num p1.den)) (Int.mul p2.den q.den) =
         Int.mul (Int.add (Int.mul p2.num q.den) (Int.mul q.num p2.den)) (Int.mul p1.den q.den)
  rw [Int.add_mul, Int.add_mul]
  have h_term1 : Int.mul (Int.mul p1.num q.den) (Int.mul p2.den q.den) =
                 Int.mul (Int.mul p2.num q.den) (Int.mul p1.den q.den) := by
    rw [Int.mul_mul_mul_comm p1.num q.den p2.den q.den,
        Int.mul_mul_mul_comm p2.num q.den p1.den q.den,
        h]
  have h_term2 : Int.mul (Int.mul q.num p1.den) (Int.mul p2.den q.den) =
                 Int.mul (Int.mul q.num p2.den) (Int.mul p1.den q.den) :=
    Int.mul_mul_mul_comm q.num p1.den p2.den q.den
  rw [h_term1, h_term2]

theorem rel_addPre_right (p : PreRat) {q1 q2 : PreRat} (h : Rel q1 q2) :
    Rel (addPre p q1) (addPre p q2) :=
  rel_trans (addPre_comm p q1) (rel_trans (rel_addPre_left h p) (addPre_comm q2 p))

theorem rel_addPre {p1 p2 q1 q2 : PreRat} (hp : Rel p1 p2) (hq : Rel q1 q2) :
    Rel (addPre p1 q1) (addPre p2 q2) :=
  rel_trans (rel_addPre_left hp q1) (rel_addPre_right p2 hq)

/-- Rational addition. -/
def add (q1 q2 : Rat) : Rat :=
  Quotient.liftOn₂ q1 q2 (fun p1 p2 => Quotient.mk Rat.ratSetoid (addPre p1 p2)) (by
    intro p1 q1 p2 q2 hp hq
    apply Quotient.sound
    exact rel_addPre hp hq
  )

/-- Rational addition is commutative. -/
theorem add_comm (q1 q2 : Rat) : add q1 q2 = add q2 q1 := by
  refine Quotient.inductionOn₂ q1 q2 (fun p1 p2 => ?_)
  apply Quotient.sound
  exact addPre_comm p1 p2

/-- Raw pre-rational multiplication: `n1/d1 * n2/d2 = (n1*n2) / (d1*d2)`. -/
def mulPre (p1 p2 : PreRat) : PreRat :=
  ⟨Int.mul p1.num p2.num,
   Int.mul p1.den p2.den,
   Int.mul_ne_zero p1.den_nz p2.den_nz⟩

theorem mulPre_comm (p1 p2 : PreRat) : Rel (mulPre p1 p2) (mulPre p2 p1) := by
  change Int.mul (Int.mul p1.num p2.num) (Int.mul p2.den p1.den) =
         Int.mul (Int.mul p2.num p1.num) (Int.mul p1.den p2.den)
  rw [Int.mul_comm p1.num p2.num, Int.mul_comm p2.den p1.den]

theorem rel_mulPre_left {p1 p2 : PreRat} (h : Rel p1 p2) (q : PreRat) :
    Rel (mulPre p1 q) (mulPre p2 q) := by
  change Int.mul p1.num p2.den = Int.mul p2.num p1.den at h
  change Int.mul (Int.mul p1.num q.num) (Int.mul p2.den q.den) =
         Int.mul (Int.mul p2.num q.num) (Int.mul p1.den q.den)
  rw [Int.mul_mul_mul_comm p1.num q.num p2.den q.den,
      Int.mul_mul_mul_comm p2.num q.num p1.den q.den,
      h]

theorem rel_mulPre_right (p : PreRat) {q1 q2 : PreRat} (h : Rel q1 q2) :
    Rel (mulPre p q1) (mulPre p q2) :=
  rel_trans (mulPre_comm p q1) (rel_trans (rel_mulPre_left h p) (mulPre_comm q2 p))

theorem rel_mulPre {p1 p2 q1 q2 : PreRat} (hp : Rel p1 p2) (hq : Rel q1 q2) :
    Rel (mulPre p1 q1) (mulPre p2 q2) :=
  rel_trans (rel_mulPre_left hp q1) (rel_mulPre_right p2 hq)

/-- Rational multiplication. -/
def mul (q1 q2 : Rat) : Rat :=
  Quotient.liftOn₂ q1 q2 (fun p1 p2 => Quotient.mk Rat.ratSetoid (mulPre p1 p2)) (by
    intro p1 q1 p2 q2 hp hq
    apply Quotient.sound
    exact rel_mulPre hp hq
  )

/-- Rational multiplication is commutative. -/
theorem mul_comm (q1 q2 : Rat) : mul q1 q2 = mul q2 q1 := by
  refine Quotient.inductionOn₂ q1 q2 (fun p1 p2 => ?_)
  apply Quotient.sound
  exact mulPre_comm p1 p2

/-- Raw pre-rational negation: `-(n/d) = (-n)/d`. -/
def negPre (p : PreRat) : PreRat :=
  ⟨Int.neg p.num, p.den, p.den_nz⟩

theorem rel_negPre {p1 p2 : PreRat} (h : Rel p1 p2) : Rel (negPre p1) (negPre p2) := by
  change Int.mul p1.num p2.den = Int.mul p2.num p1.den at h
  change Int.mul (Int.neg p1.num) p2.den = Int.mul (Int.neg p2.num) p1.den
  rw [Int.neg_mul, Int.neg_mul, h]

/-- Rational negation. -/
def neg (q : Rat) : Rat :=
  Quotient.liftOn q (fun p => Quotient.mk Rat.ratSetoid (negPre p)) (by
    intro p1 p2 h
    apply Quotient.sound
    exact rel_negPre h
  )

/-- Rational subtraction: `q1 - q2 = q1 + (-q2)`. -/
def sub (q1 q2 : Rat) : Rat := add q1 (neg q2)

/-- Rational inverse: for `q ≠ 0`, `inv (n/d) = d/n`. -/
noncomputable def inv (q : Rat) : Rat :=
  Quotient.liftOn q (fun p =>
    if h : p.num = Int.zero then zero
    else mk p.den p.num h
  ) (by
    intro p1 p2 hrel
    change Int.mul p1.num p2.den = Int.mul p2.num p1.den at hrel
    cases Classical.em (p1.num = Int.zero) with
    | inl h1 =>
        have h2 : p2.num = Int.zero := by
          have h_zero : Int.mul Int.zero p2.den = Int.mul p2.num p1.den := by rw [← h1, hrel]
          rw [Int.zero_mul] at h_zero
          have h_prod : Int.mul p2.num p1.den = Int.zero := h_zero.symm
          cases Classical.em (p2.num = Int.zero) with
          | inl h2_zero => exact h2_zero
          | inr h2_ne =>
              have h_contra := Int.mul_ne_zero h2_ne p1.den_nz
              exact absurd h_prod h_contra
        have h_left : (if h : p1.num = Int.zero then zero else mk p1.den p1.num h) = zero :=
          dif_pos h1
        have h_right : (if h : p2.num = Int.zero then zero else mk p2.den p2.num h) = zero :=
          dif_pos h2
        rw [h_left, h_right]
    | inr h1 =>
        have h2 : p2.num ≠ Int.zero := by
          intro h_zero
          have h_prod : Int.mul p1.num p2.den = Int.mul Int.zero p1.den := by rw [hrel, h_zero]
          rw [Int.zero_mul] at h_prod
          have h_contra := Int.mul_ne_zero h1 p2.den_nz
          exact absurd h_prod h_contra
        have h_left : (if h : p1.num = Int.zero then zero else mk p1.den p1.num h) = mk p1.den p1.num h1 :=
          dif_neg h1
        have h_right : (if h : p2.num = Int.zero then zero else mk p2.den p2.num h) = mk p2.den p2.num h2 :=
          dif_neg h2
        rw [h_left, h_right]
        apply Quotient.sound
        change Int.mul p1.den p2.num = Int.mul p2.den p1.num
        calc
          Int.mul p1.den p2.num = Int.mul p2.num p1.den := Int.mul_comm p1.den p2.num
          _ = Int.mul p1.num p2.den := hrel.symm
          _ = Int.mul p2.den p1.num := Int.mul_comm p1.num p2.den
  )

/-- Rational division: `q1 / q2 = q1 * inv q2`. -/
noncomputable def div (q1 q2 : Rat) : Rat := mul q1 (inv q2)

/-- Zero is a left additive identity. -/
theorem zero_add (q : Rat) : add zero q = q := by
  refine Quotient.inductionOn q (fun p => ?_)
  apply Quotient.sound
  change Int.mul (Int.add (Int.mul Int.zero p.den) (Int.mul p.num Int.one)) p.den =
         Int.mul p.num (Int.mul Int.one p.den)
  rw [Int.zero_mul, Int.mul_one, Int.zero_add, Int.one_mul]

/-- Zero is a right additive identity. -/
theorem add_zero (q : Rat) : add q zero = q := by
  rw [add_comm, zero_add]

/-- Additive inverse cancels on the left. -/
theorem add_left_neg (q : Rat) : add (neg q) q = zero := by
  refine Quotient.inductionOn q (fun p => ?_)
  apply Quotient.sound
  change Int.mul (Int.add (Int.mul (Int.neg p.num) p.den) (Int.mul p.num p.den)) Int.one =
         Int.mul Int.zero (Int.mul p.den p.den)
  rw [Int.neg_mul, Int.add_left_neg, Int.zero_mul, Int.zero_mul]

/-- One is a left multiplicative identity. -/
theorem one_mul (q : Rat) : mul one q = q := by
  refine Quotient.inductionOn q (fun p => ?_)
  apply Quotient.sound
  change Int.mul (Int.mul Int.one p.num) p.den =
         Int.mul p.num (Int.mul Int.one p.den)
  rw [Int.one_mul, Int.one_mul]

/-- One is a right multiplicative identity. -/
theorem mul_one (q : Rat) : mul q one = q := by
  rw [mul_comm, one_mul]

/-- Rational multiplication is associative. -/
theorem mul_assoc (q1 q2 q3 : Rat) : mul (mul q1 q2) q3 = mul q1 (mul q2 q3) := by
  refine Quotient.inductionOn q1 (fun p1 => ?_)
  refine Quotient.inductionOn q2 (fun p2 => ?_)
  refine Quotient.inductionOn q3 (fun p3 => ?_)
  apply Quotient.sound
  change Int.mul (Int.mul (Int.mul p1.num p2.num) p3.num) (Int.mul p1.den (Int.mul p2.den p3.den)) =
         Int.mul (Int.mul p1.num (Int.mul p2.num p3.num)) (Int.mul (Int.mul p1.den p2.den) p3.den)
  rw [Int.mul_assoc p1.num p2.num p3.num, Int.mul_assoc p1.den p2.den p3.den]

/-- Rational addition is associative. -/
theorem add_assoc (q1 q2 q3 : Rat) : add (add q1 q2) q3 = add q1 (add q2 q3) := by
  refine Quotient.inductionOn q1 (fun p1 => ?_)
  refine Quotient.inductionOn q2 (fun p2 => ?_)
  refine Quotient.inductionOn q3 (fun p3 => ?_)
  apply Quotient.sound
  change Int.mul (Int.add (Int.mul (Int.add (Int.mul p1.num p2.den) (Int.mul p2.num p1.den)) p3.den)
                          (Int.mul p3.num (Int.mul p1.den p2.den)))
                 (Int.mul p1.den (Int.mul p2.den p3.den)) =
         Int.mul (Int.add (Int.mul p1.num (Int.mul p2.den p3.den))
                          (Int.mul (Int.add (Int.mul p2.num p3.den) (Int.mul p3.num p2.den)) p1.den))
                 (Int.mul (Int.mul p1.den p2.den) p3.den)
  have h_num : Int.add (Int.mul (Int.add (Int.mul p1.num p2.den) (Int.mul p2.num p1.den)) p3.den)
                       (Int.mul p3.num (Int.mul p1.den p2.den)) =
               Int.add (Int.mul p1.num (Int.mul p2.den p3.den))
                       (Int.mul (Int.add (Int.mul p2.num p3.den) (Int.mul p3.num p2.den)) p1.den) := by
    rw [Int.add_mul, Int.mul_assoc p1.num p2.den p3.den,
        Int.mul_assoc p2.num p1.den p3.den,
        Int.add_mul,
        Int.mul_assoc p2.num p3.den p1.den,
        Int.mul_assoc p3.num p2.den p1.den,
        Int.mul_comm p1.den p3.den,
        Int.add_assoc,
        Int.mul_comm p1.den p2.den]
  have h_den : Int.mul p1.den (Int.mul p2.den p3.den) =
               Int.mul (Int.mul p1.den p2.den) p3.den := (Int.mul_assoc p1.den p2.den p3.den).symm
  rw [h_num, h_den]

/-- Inverse cancels to one for non-zero rationals. -/
theorem mul_inv_cancel (q : Rat) (hq : q ≠ zero) : mul q (inv q) = one := by
  induction q using Quotient.inductionOn with
  | h p =>
    have h_num_nz : p.num ≠ Int.zero := by
      intro h_zero
      apply hq
      apply Quotient.sound
      change Int.mul p.num Int.one = Int.mul Int.zero p.den
      rw [h_zero, Int.zero_mul, Int.zero_mul]
    have h_inv : inv (Quotient.mk ratSetoid p) = mk p.den p.num h_num_nz := by
      change (if h : p.num = Int.zero then zero else mk p.den p.num h) = mk p.den p.num h_num_nz
      rw [dif_neg h_num_nz]
    rw [h_inv]
    apply Quotient.sound
    change Int.mul (Int.mul p.num p.den) Int.one = Int.mul Int.one (Int.mul p.den p.num)
    rw [Int.mul_one, Int.one_mul, Int.mul_comm p.num p.den]

/-- Multiplication distributes over addition. -/
theorem mul_add (q1 q2 q3 : Rat) : mul q1 (add q2 q3) = add (mul q1 q2) (mul q1 q3) := by
  refine Quotient.inductionOn q1 (fun p1 => ?_)
  refine Quotient.inductionOn q2 (fun p2 => ?_)
  refine Quotient.inductionOn q3 (fun p3 => ?_)
  apply Quotient.sound
  change Int.mul (Int.mul p1.num (Int.add (Int.mul p2.num p3.den) (Int.mul p3.num p2.den)))
                 (Int.mul (Int.mul p1.den p2.den) (Int.mul p1.den p3.den)) =
         Int.mul (Int.add (Int.mul (Int.mul p1.num p2.num) (Int.mul p1.den p3.den))
                          (Int.mul (Int.mul p1.num p3.num) (Int.mul p1.den p2.den)))
                 (Int.mul p1.den (Int.mul p2.den p3.den))
  rw [Int.mul_add, Int.add_mul, Int.add_mul]
  have h1 : Int.mul (Int.mul p1.num (Int.mul p2.num p3.den))
                    (Int.mul (Int.mul p1.den p2.den) (Int.mul p1.den p3.den)) =
            Int.mul (Int.mul (Int.mul p1.num p2.num) (Int.mul p1.den p3.den))
                    (Int.mul p1.den (Int.mul p2.den p3.den)) := by
    rw [← Int.mul_assoc p1.num p2.num p3.den]
    calc
      Int.mul (Int.mul (Int.mul p1.num p2.num) p3.den) (Int.mul (Int.mul p1.den p2.den) (Int.mul p1.den p3.den))
        = Int.mul (Int.mul (Int.mul p1.num p2.num) (Int.mul p1.den p2.den)) (Int.mul p3.den (Int.mul p1.den p3.den)) := by
            rw [Int.mul_mul_mul_comm (Int.mul p1.num p2.num) p3.den (Int.mul p1.den p2.den) (Int.mul p1.den p3.den)]
      _ = Int.mul (Int.mul (Int.mul p1.num p2.num) (Int.mul p1.den p3.den)) (Int.mul p3.den (Int.mul p1.den p2.den)) := by
            rw [Int.mul_mul_swap (Int.mul p1.num p2.num) (Int.mul p1.den p2.den) (Int.mul p1.den p3.den) p3.den]
      _ = Int.mul (Int.mul (Int.mul p1.num p2.num) (Int.mul p1.den p3.den)) (Int.mul (Int.mul p1.den p2.den) p3.den) := by
            rw [Int.mul_comm p3.den (Int.mul p1.den p2.den)]
      _ = Int.mul (Int.mul (Int.mul p1.num p2.num) (Int.mul p1.den p3.den)) (Int.mul p1.den (Int.mul p2.den p3.den)) := by
            rw [Int.mul_assoc p1.den p2.den p3.den]
  have h2 : Int.mul (Int.mul p1.num (Int.mul p3.num p2.den))
                    (Int.mul (Int.mul p1.den p2.den) (Int.mul p1.den p3.den)) =
            Int.mul (Int.mul (Int.mul p1.num p3.num) (Int.mul p1.den p2.den))
                    (Int.mul p1.den (Int.mul p2.den p3.den)) := by
    rw [← Int.mul_assoc p1.num p3.num p2.den]
    calc
      Int.mul (Int.mul (Int.mul p1.num p3.num) p2.den) (Int.mul (Int.mul p1.den p2.den) (Int.mul p1.den p3.den))
        = Int.mul (Int.mul (Int.mul p1.num p3.num) p2.den) (Int.mul (Int.mul p1.den p3.den) (Int.mul p1.den p2.den)) := by
            rw [Int.mul_comm (Int.mul p1.den p2.den) (Int.mul p1.den p3.den)]
      _ = Int.mul (Int.mul (Int.mul p1.num p3.num) (Int.mul p1.den p3.den)) (Int.mul p2.den (Int.mul p1.den p2.den)) := by
            rw [Int.mul_mul_mul_comm (Int.mul p1.num p3.num) p2.den (Int.mul p1.den p3.den) (Int.mul p1.den p2.den)]
      _ = Int.mul (Int.mul (Int.mul p1.num p3.num) (Int.mul p1.den p2.den)) (Int.mul p2.den (Int.mul p1.den p3.den)) := by
            rw [Int.mul_mul_swap (Int.mul p1.num p3.num) (Int.mul p1.den p3.den) (Int.mul p1.den p2.den) p2.den]
      _ = Int.mul (Int.mul (Int.mul p1.num p3.num) (Int.mul p1.den p2.den)) (Int.mul (Int.mul p1.den p3.den) p2.den) := by
            rw [Int.mul_comm p2.den (Int.mul p1.den p3.den)]
      _ = Int.mul (Int.mul (Int.mul p1.num p3.num) (Int.mul p1.den p2.den)) (Int.mul p1.den (Int.mul p3.den p2.den)) := by
            rw [Int.mul_assoc p1.den p3.den p2.den]
      _ = Int.mul (Int.mul (Int.mul p1.num p3.num) (Int.mul p1.den p2.den)) (Int.mul p1.den (Int.mul p2.den p3.den)) := by
            rw [Int.mul_comm p3.den p2.den]
  rw [h1, h2]

/-- Constructive field class on a type `α`. -/
class Field (α : Type) where
  add : α → α → α
  zero : α
  neg : α → α
  sub : α → α → α
  mul : α → α → α
  one : α
  inv : α → α
  div : α → α → α
  zero_ne_one : zero ≠ one
  add_comm : ∀ a b, add a b = add b a
  add_assoc : ∀ a b c, add (add a b) c = add a (add b c)
  zero_add : ∀ a, add zero a = a
  add_zero : ∀ a, add a zero = a
  add_left_neg : ∀ a, add (neg a) a = zero
  mul_comm : ∀ a b, mul a b = mul b a
  mul_assoc : ∀ a b c, mul (mul a b) c = mul a (mul b c)
  one_mul : ∀ a, mul one a = a
  mul_one : ∀ a, mul a one = a
  mul_inv_cancel : ∀ a, a ≠ zero → mul a (inv a) = one
  mul_add : ∀ a b c, mul a (add b c) = add (mul a b) (mul a c)

/-- Canonical `Field` instance for `Rat`. -/
noncomputable def field : Field Rat where
  add := add
  zero := zero
  neg := neg
  sub := sub
  mul := mul
  one := one
  inv := inv
  div := div
  zero_ne_one := zero_ne_one
  add_comm := add_comm
  add_assoc := add_assoc
  zero_add := zero_add
  add_zero := add_zero
  add_left_neg := add_left_neg
  mul_comm := mul_comm
  mul_assoc := mul_assoc
  one_mul := one_mul
  mul_one := mul_one
  mul_inv_cancel := mul_inv_cancel
  mul_add := mul_add

noncomputable instance : Field Rat := field

theorem neg_neg (q : Rat) : neg (neg q) = q := by
  refine Quotient.inductionOn q (fun p => ?_)
  apply Quotient.sound
  change Rel (negPre (negPre p)) p
  change Int.mul (Int.neg (Int.neg p.num)) p.den = Int.mul p.num p.den
  rw [Int.neg_neg]

theorem neg_zero : neg zero = zero := by
  apply Quotient.sound
  change Rel (negPre ⟨Int.zero, Int.one, one_ne_zero⟩) ⟨Int.zero, Int.one, one_ne_zero⟩
  change Int.mul (Int.neg Int.zero) Int.one = Int.mul Int.zero Int.one
  rw [Int.neg_zero]

theorem add_right_neg (q : Rat) : add q (neg q) = zero := by
  rw [add_comm, add_left_neg]

theorem sub_self (q : Rat) : sub q q = zero := add_right_neg q

theorem neg_add (q1 q2 : Rat) : neg (add q1 q2) = add (neg q1) (neg q2) := by
  refine Quotient.inductionOn₂ q1 q2 (fun p1 p2 => ?_)
  apply Quotient.sound
  change Rel (negPre (addPre p1 p2)) (addPre (negPre p1) (negPre p2))
  change Int.mul (Int.neg (Int.add (Int.mul p1.num p2.den) (Int.mul p2.num p1.den)))
                 (Int.mul p1.den p2.den) =
         Int.mul (Int.add (Int.mul (Int.neg p1.num) p2.den) (Int.mul (Int.neg p2.num) p1.den))
                 (Int.mul p1.den p2.den)
  rw [Int.neg_add, Int.neg_mul, Int.neg_mul]

theorem sub_add_sub (a b c : Rat) : add (sub c b) (sub b a) = sub c a := by
  calc
    add (sub c b) (sub b a) = add (add c (neg b)) (add b (neg a)) := rfl
    _ = add c (add (neg b) (add b (neg a))) := by rw [add_assoc]
    _ = add c (add (add (neg b) b) (neg a)) := by rw [← add_assoc (neg b) b (neg a)]
    _ = add c (add zero (neg a)) := by rw [add_left_neg]
    _ = add c (neg a) := by rw [zero_add]
    _ = sub c a := rfl

theorem sub_sub_cancel (a b : Rat) : sub a (sub a b) = b := by
  calc
    sub a (sub a b) = add a (neg (add a (neg b))) := rfl
    _ = add a (add (neg a) (neg (neg b))) := by rw [neg_add]
    _ = add a (add (neg a) b) := by rw [neg_neg]
    _ = add (add a (neg a)) b := by rw [← add_assoc]
    _ = add zero b := by rw [add_right_neg]
    _ = b := zero_add b

/-- Construct a rational from a natural numerator and non-zero natural denominator. -/
def ofNats (n k : Nat) (hk : k ≠ Nat.zero) : Rat :=
  mk (Int.ofNat n) (Int.ofNat k) (Int.ofNat_ne_zero hk)

theorem ofNat_eq_ofNats (n : Nat) : ofNat n = ofNats n Nat.one (fun h => Nat.zero_ne_succ Nat.zero h.symm) := rfl

theorem one_eq_ofNats : one = ofNats Nat.one Nat.one (fun h => Nat.zero_ne_succ Nat.zero h.symm) := rfl

/-- A rational number is positive if it is represented by non-zero natural numerator and denominator. -/
def Pos (q : Rat) : Prop :=
  ∃ n k : Nat, ∃ (_hn : n ≠ Nat.zero) (hk : k ≠ Nat.zero), q = ofNats n k hk

theorem pos_one : Pos one := by
  refine ⟨Nat.one, Nat.one, (fun h => Nat.zero_ne_succ Nat.zero h.symm),
          (fun h => Nat.zero_ne_succ Nat.zero h.symm), rfl⟩

theorem not_pos_zero : ¬ Pos zero := by
  intro ⟨n, k, hn, hk, hq⟩
  have h_sound : Rel ⟨Int.zero, Int.one, one_ne_zero⟩ ⟨Int.ofNat n, Int.ofNat k, Int.ofNat_ne_zero hk⟩ :=
    Quotient.exact hq
  change Int.mul Int.zero (Int.ofNat k) = Int.mul (Int.ofNat n) Int.one at h_sound
  rw [Int.zero_mul, Int.mul_one] at h_sound
  have hn0 := Int.ofNat_inj h_sound.symm
  exact hn hn0

theorem ofNats_add (n1 k1 : Nat) (hk1 : k1 ≠ Nat.zero) (n2 k2 : Nat) (hk2 : k2 ≠ Nat.zero) :
    add (ofNats n1 k1 hk1) (ofNats n2 k2 hk2) =
    ofNats (Nat.add (Nat.mul n1 k2) (Nat.mul n2 k1)) (Nat.mul k1 k2) (Nat.mul_ne_zero hk1 hk2) := by
  apply Quotient.sound
  change Rel (addPre ⟨Int.ofNat n1, Int.ofNat k1, Int.ofNat_ne_zero hk1⟩
                     ⟨Int.ofNat n2, Int.ofNat k2, Int.ofNat_ne_zero hk2⟩)
             ⟨Int.ofNat (Nat.add (Nat.mul n1 k2) (Nat.mul n2 k1)),
              Int.ofNat (Nat.mul k1 k2),
              Int.ofNat_ne_zero (Nat.mul_ne_zero hk1 hk2)⟩
  change Int.mul (Int.add (Int.mul (Int.ofNat n1) (Int.ofNat k2))
                          (Int.mul (Int.ofNat n2) (Int.ofNat k1)))
                 (Int.ofNat (Nat.mul k1 k2)) =
         Int.mul (Int.ofNat (Nat.add (Nat.mul n1 k2) (Nat.mul n2 k1)))
                 (Int.mul (Int.ofNat k1) (Int.ofNat k2))
  rw [← Int.ofNat_mul n1 k2, ← Int.ofNat_mul n2 k1,
      ← Int.ofNat_add, ← Int.ofNat_mul k1 k2]

theorem pos_add {q1 q2 : Rat} (h1 : Pos q1) (h2 : Pos q2) : Pos (add q1 q2) := by
  rcases h1 with ⟨n1, k1, hn1, hk1, rfl⟩
  rcases h2 with ⟨n2, k2, hn2, hk2, rfl⟩
  rw [ofNats_add n1 k1 hk1 n2 k2 hk2]
  have hk : Nat.mul k1 k2 ≠ Nat.zero := Nat.mul_ne_zero hk1 hk2
  have hprod1 : Nat.mul n1 k2 ≠ Nat.zero := Nat.mul_ne_zero hn1 hk2
  have hn : Nat.add (Nat.mul n1 k2) (Nat.mul n2 k1) ≠ Nat.zero := by
    intro hz
    have h1 := (Nat.add_eq_zero hz).1
    exact hprod1 h1
  refine ⟨Nat.add (Nat.mul n1 k2) (Nat.mul n2 k1), Nat.mul k1 k2, hn, hk, rfl⟩

theorem ofNats_mul (n1 k1 : Nat) (hk1 : k1 ≠ Nat.zero) (n2 k2 : Nat) (hk2 : k2 ≠ Nat.zero) :
    mul (ofNats n1 k1 hk1) (ofNats n2 k2 hk2) =
    ofNats (Nat.mul n1 n2) (Nat.mul k1 k2) (Nat.mul_ne_zero hk1 hk2) := by
  apply Quotient.sound
  change Rel (mulPre ⟨Int.ofNat n1, Int.ofNat k1, Int.ofNat_ne_zero hk1⟩
                     ⟨Int.ofNat n2, Int.ofNat k2, Int.ofNat_ne_zero hk2⟩)
             ⟨Int.ofNat (Nat.mul n1 n2),
              Int.ofNat (Nat.mul k1 k2),
              Int.ofNat_ne_zero (Nat.mul_ne_zero hk1 hk2)⟩
  change Int.mul (Int.mul (Int.ofNat n1) (Int.ofNat n2)) (Int.ofNat (Nat.mul k1 k2)) =
         Int.mul (Int.ofNat (Nat.mul n1 n2)) (Int.mul (Int.ofNat k1) (Int.ofNat k2))
  rw [← Int.ofNat_mul n1 n2, ← Int.ofNat_mul k1 k2]

theorem pos_mul {q1 q2 : Rat} (h1 : Pos q1) (h2 : Pos q2) : Pos (mul q1 q2) := by
  rcases h1 with ⟨n1, k1, hn1, hk1, rfl⟩
  rcases h2 with ⟨n2, k2, hn2, hk2, rfl⟩
  rw [ofNats_mul n1 k1 hk1 n2 k2 hk2]
  have hk : Nat.mul k1 k2 ≠ Nat.zero := Nat.mul_ne_zero hk1 hk2
  have hn : Nat.mul n1 n2 ≠ Nat.zero := Nat.mul_ne_zero hn1 hn2
  exact ⟨Nat.mul n1 n2, Nat.mul k1 k2, hn, hk, rfl⟩

/-- Strict ordering on rationals: `p < q` iff `q - p` is strictly positive. -/
def Lt (p q : Rat) : Prop := Pos (sub q p)

/-- Non-strict ordering on rationals. -/
def Le (p q : Rat) : Prop := p = q ∨ Lt p q

theorem lt_irrefl (p : Rat) : ¬ Lt p p := by
  intro h
  have hsub : sub p p = zero := sub_self p
  rw [Lt, hsub] at h
  exact not_pos_zero h

theorem lt_trans {a b c : Rat} (h1 : Lt a b) (h2 : Lt b c) : Lt a c := by
  have h_eq : sub c a = add (sub c b) (sub b a) := (sub_add_sub a b c).symm
  rw [Lt, h_eq]
  exact pos_add h2 h1

theorem exists_lt (r : Rat) : ∃ q : Rat, Lt q r := by
  refine ⟨sub r one, ?_⟩
  show Pos (sub r (sub r one))
  rw [sub_sub_cancel]
  exact pos_one

theorem ofNats_sub_half (n k : Nat) (hk : k ≠ Nat.zero) :
    let hk2 : Nat.add k k ≠ Nat.zero := fun hz => hk (Nat.add_eq_zero hz).1
    sub (ofNats n k hk) (ofNats n (Nat.add k k) hk2) = ofNats n (Nat.add k k) hk2 := by
  intro hk2
  apply Quotient.sound
  change Rel (addPre ⟨Int.ofNat n, Int.ofNat k, Int.ofNat_ne_zero hk⟩
                     ⟨Int.neg (Int.ofNat n), Int.ofNat (Nat.add k k), Int.ofNat_ne_zero hk2⟩)
             ⟨Int.ofNat n, Int.ofNat (Nat.add k k), Int.ofNat_ne_zero hk2⟩
  change Int.mul (Int.add (Int.mul (Int.ofNat n) (Int.ofNat (Nat.add k k)))
                          (Int.mul (Int.neg (Int.ofNat n)) (Int.ofNat k)))
                 (Int.ofNat (Nat.add k k)) =
         Int.mul (Int.ofNat n) (Int.mul (Int.ofNat k) (Int.ofNat (Nat.add k k)))
  have hkk : Int.ofNat (Nat.add k k) = Int.add (Int.ofNat k) (Int.ofNat k) := Int.ofNat_add k k
  have h_add : Int.mul (Int.ofNat n) (Int.ofNat (Nat.add k k)) =
               Int.add (Int.mul (Int.ofNat n) (Int.ofNat k)) (Int.mul (Int.ofNat n) (Int.ofNat k)) := by
    rw [hkk, Int.mul_add]
  have h_neg : Int.mul (Int.neg (Int.ofNat n)) (Int.ofNat k) =
               Int.neg (Int.mul (Int.ofNat n) (Int.ofNat k)) := Int.neg_mul (Int.ofNat n) (Int.ofNat k)
  have h_num : Int.add (Int.mul (Int.ofNat n) (Int.ofNat (Nat.add k k)))
                       (Int.mul (Int.neg (Int.ofNat n)) (Int.ofNat k)) =
               Int.mul (Int.ofNat n) (Int.ofNat k) := by
    rw [h_add, h_neg]
    exact Int.add_sub_cancel (Int.mul (Int.ofNat n) (Int.ofNat k)) (Int.mul (Int.ofNat n) (Int.ofNat k))
  rw [h_num, Int.mul_assoc]

theorem rat_dense {p q : Rat} (h : Lt p q) : ∃ m : Rat, Lt p m ∧ Lt m q := by
  rcases h with ⟨n, k, hn, hk, hsub⟩
  have hk2 : Nat.add k k ≠ Nat.zero := fun hz => hk (Nat.add_eq_zero hz).1
  let δ := ofNats n (Nat.add k k) hk2
  have hδ : Pos δ := ⟨n, Nat.add k k, hn, hk2, rfl⟩
  refine ⟨add p δ, ?_, ?_⟩
  · show Pos (sub (add p δ) p)
    have h1 : sub (add p δ) p = δ := by
      calc
        sub (add p δ) p = add (add p δ) (neg p) := rfl
        _ = add δ (add p (neg p)) := by rw [add_comm p δ, add_assoc]
        _ = add δ zero := by rw [add_right_neg]
        _ = δ := add_zero δ
    rw [h1]
    exact hδ
  · show Pos (sub q (add p δ))
    have h2 : sub q (add p δ) = δ := by
      calc
        sub q (add p δ) = add q (neg (add p δ)) := rfl
        _ = add q (add (neg p) (neg δ)) := by rw [neg_add]
        _ = add (add q (neg p)) (neg δ) := by rw [← add_assoc]
        _ = sub (sub q p) δ := rfl
        _ = sub (ofNats n k hk) δ := by rw [hsub]
        _ = δ := ofNats_sub_half n k hk
    rw [h2]
    exact hδ

theorem nat_succ_mul_sub (k j' : Nat) :
    Nat.add (Nat.succ (Nat.mul (Nat.succ k) j')) k = Nat.mul (Nat.succ k) (Nat.succ j') := by
  calc
    Nat.add (Nat.succ (Nat.mul (Nat.succ k) j')) k
      = Nat.add k (Nat.succ (Nat.mul (Nat.succ k) j')) := Nat.add_comm (Nat.succ (Nat.mul (Nat.succ k) j')) k
    _ = Nat.succ (Nat.add k (Nat.mul (Nat.succ k) j')) := Nat.add_succ k (Nat.mul (Nat.succ k) j')
    _ = Nat.add (Nat.succ k) (Nat.mul (Nat.succ k) j') := (Nat.succ_add k (Nat.mul (Nat.succ k) j')).symm
    _ = Nat.add (Nat.mul (Nat.succ k) j') (Nat.succ k) := Nat.add_comm (Nat.succ k) (Nat.mul (Nat.succ k) j')
    _ = Nat.mul (Nat.succ k) (Nat.succ j') := (Nat.mul_succ (Nat.succ k) j').symm

theorem ofNats_bounded_by_succ (k j' : Nat) :
    let _hk : Nat.succ k ≠ Nat.zero := fun h => Nat.zero_ne_succ k h.symm
    let hj : Nat.succ j' ≠ Nat.zero := fun h => Nat.zero_ne_succ j' h.symm
    Lt (ofNats k (Nat.succ j') hj) (ofNat (Nat.succ k)) := by
  intro _hk hj
  show Pos (sub (ofNat (Nat.succ k)) (ofNats k (Nat.succ j') hj))
  have hsub : sub (ofNat (Nat.succ k)) (ofNats k (Nat.succ j') hj) =
              ofNats (Nat.succ (Nat.mul (Nat.succ k) j')) (Nat.succ j') hj := by
    apply Quotient.sound
    change Rel (addPre ⟨Int.ofNat (Nat.succ k), Int.one, one_ne_zero⟩
                       ⟨Int.neg (Int.ofNat k), Int.ofNat (Nat.succ j'), Int.ofNat_ne_zero hj⟩)
               ⟨Int.ofNat (Nat.succ (Nat.mul (Nat.succ k) j')),
                Int.ofNat (Nat.succ j'), Int.ofNat_ne_zero hj⟩
    change Int.mul (Int.add (Int.mul (Int.ofNat (Nat.succ k)) (Int.ofNat (Nat.succ j')))
                            (Int.mul (Int.neg (Int.ofNat k)) Int.one))
                   (Int.ofNat (Nat.succ j')) =
           Int.mul (Int.ofNat (Nat.succ (Nat.mul (Nat.succ k) j')))
                   (Int.mul Int.one (Int.ofNat (Nat.succ j')))
    rw [Int.one_mul, Int.mul_one]
    rw [← Int.ofNat_mul (Nat.succ k) (Nat.succ j')]
    have h_add : Int.ofNat (Nat.mul (Nat.succ k) (Nat.succ j')) =
                 Int.add (Int.ofNat (Nat.succ (Nat.mul (Nat.succ k) j'))) (Int.ofNat k) := by
      rw [← Int.ofNat_add, nat_succ_mul_sub]
    rw [h_add]
    change Int.mul (Int.sub (Int.add (Int.ofNat (Nat.succ (Nat.mul (Nat.succ k) j'))) (Int.ofNat k)) (Int.ofNat k))
                   (Int.ofNat (Nat.succ j')) =
           Int.mul (Int.ofNat (Nat.succ (Nat.mul (Nat.succ k) j'))) (Int.ofNat (Nat.succ j'))
    rw [Int.add_sub_cancel]
  rw [hsub]
  refine ⟨Nat.succ (Nat.mul (Nat.succ k) j'), Nat.succ j',
          (fun h => Nat.zero_ne_succ (Nat.mul (Nat.succ k) j') h.symm),
          hj, rfl⟩

theorem ofNats_neg_lt_one (k : Nat) (j : Nat) (hj : j ≠ Nat.zero) :
    Lt (mk (Int.neg (Int.ofNat k)) (Int.ofNat j) (Int.ofNat_ne_zero hj)) (ofNat Nat.one) := by
  show Pos (sub (ofNat Nat.one) (mk (Int.neg (Int.ofNat k)) (Int.ofNat j) (Int.ofNat_ne_zero hj)))
  have hsub : sub (ofNat Nat.one) (mk (Int.neg (Int.ofNat k)) (Int.ofNat j) (Int.ofNat_ne_zero hj)) =
              ofNats (Nat.add j k) j hj := by
    apply Quotient.sound
    change Rel (addPre ⟨Int.one, Int.one, one_ne_zero⟩
                       ⟨Int.neg (Int.neg (Int.ofNat k)), Int.ofNat j, Int.ofNat_ne_zero hj⟩)
               ⟨Int.ofNat (Nat.add j k), Int.ofNat j, Int.ofNat_ne_zero hj⟩
    rw [Int.neg_neg]
    change Int.mul (Int.add (Int.mul Int.one (Int.ofNat j))
                            (Int.mul (Int.ofNat k) Int.one))
                   (Int.ofNat j) =
           Int.mul (Int.ofNat (Nat.add j k)) (Int.mul Int.one (Int.ofNat j))
    rw [Int.one_mul, Int.mul_one, ← Int.ofNat_add]
  rw [hsub]
  have hjk : Nat.add j k ≠ Nat.zero := by
    intro hz
    have := (Nat.add_eq_zero hz).1
    exact hj this
  exact ⟨Nat.add j k, j, hjk, hj, rfl⟩

theorem rat_archimedean (M : Rat) : ∃ n : Nat, Lt M (ofNat n) := by
  refine Quotient.inductionOn M (fun ⟨a, b, hb⟩ => ?_)
  rcases Int.int_cases a with ha_zero | ⟨ka, hka, rfl⟩ | ⟨ka, hka, rfl⟩
  · -- a = zero
    refine ⟨Nat.one, ?_⟩
    show Pos (Quotient.mk ratSetoid (addPre ⟨Int.ofNat Nat.one, Int.one, one_ne_zero⟩ (negPre ⟨a, b, hb⟩)))
    subst ha_zero
    refine ⟨Nat.one, Nat.one, (fun h => Nat.zero_ne_succ Nat.zero h.symm),
            (fun h => Nat.zero_ne_succ Nat.zero h.symm), ?_⟩
    apply Quotient.sound
    change Rel (addPre ⟨Int.one, Int.one, one_ne_zero⟩ ⟨Int.neg Int.zero, b, hb⟩)
               ⟨Int.one, Int.one, one_ne_zero⟩
    change Int.mul (Int.add (Int.mul Int.one b) (Int.mul (Int.neg Int.zero) Int.one)) Int.one =
           Int.mul Int.one (Int.mul Int.one b)
    rw [Int.one_mul, Int.neg_zero, Int.zero_mul, Int.add_zero, Int.mul_one, Int.one_mul]
  · -- a = ofNat ka, ka ≠ 0
    rcases Int.int_cases b with hb_zero | ⟨kb, hkb, rfl⟩ | ⟨kb, hkb, rfl⟩
    · exact absurd hb_zero hb
    · -- b = ofNat kb, kb ≠ 0
      cases kb with
      | zero => exact absurd rfl hkb
      | succ j' =>
          refine ⟨Nat.succ ka, ?_⟩
          show Pos (Quotient.mk ratSetoid (addPre ⟨Int.ofNat (Nat.succ ka), Int.one, one_ne_zero⟩
                                                 (negPre ⟨Int.ofNat ka, Int.ofNat (Nat.succ j'), Int.ofNat_ne_zero (fun h => Nat.zero_ne_succ j' h.symm)⟩)))
          have hj : Nat.succ j' ≠ Nat.zero := fun h => Nat.zero_ne_succ j' h.symm
          refine ⟨Nat.succ (Nat.mul (Nat.succ ka) j'), Nat.succ j',
                  (fun h => Nat.zero_ne_succ (Nat.mul (Nat.succ ka) j') h.symm),
                  hj, ?_⟩
          apply Quotient.sound
          change Rel (addPre ⟨Int.ofNat (Nat.succ ka), Int.one, one_ne_zero⟩
                             ⟨Int.neg (Int.ofNat ka), Int.ofNat (Nat.succ j'), Int.ofNat_ne_zero hj⟩)
                     ⟨Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j')), Int.ofNat (Nat.succ j'), Int.ofNat_ne_zero hj⟩
          change Int.mul (Int.add (Int.mul (Int.ofNat (Nat.succ ka)) (Int.ofNat (Nat.succ j')))
                                  (Int.mul (Int.neg (Int.ofNat ka)) Int.one))
                         (Int.ofNat (Nat.succ j')) =
                 Int.mul (Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j')))
                         (Int.mul Int.one (Int.ofNat (Nat.succ j')))
          rw [Int.one_mul, Int.mul_one]
          rw [← Int.ofNat_mul (Nat.succ ka) (Nat.succ j')]
          have h_add : Int.ofNat (Nat.mul (Nat.succ ka) (Nat.succ j')) =
                       Int.add (Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j'))) (Int.ofNat ka) := by
            rw [← Int.ofNat_add, nat_succ_mul_sub]
          rw [h_add]
          change Int.mul (Int.sub (Int.add (Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j'))) (Int.ofNat ka)) (Int.ofNat ka))
                         (Int.ofNat (Nat.succ j')) =
                 Int.mul (Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j'))) (Int.ofNat (Nat.succ j'))
          rw [Int.add_sub_cancel]
    · -- b = neg (ofNat kb), kb ≠ 0
      refine ⟨Nat.one, ?_⟩
      show Pos (Quotient.mk ratSetoid (addPre ⟨Int.ofNat Nat.one, Int.one, one_ne_zero⟩
                                             (negPre ⟨Int.ofNat ka, Int.neg (Int.ofNat kb), hb⟩)))
      have h_sum_ne : Nat.add kb ka ≠ Nat.zero := by
        intro hz; exact hkb (Nat.add_eq_zero hz).1
      refine ⟨Nat.add kb ka, kb, h_sum_ne, hkb, ?_⟩
      apply Quotient.sound
      change Rel (addPre ⟨Int.one, Int.one, one_ne_zero⟩
                         ⟨Int.neg (Int.ofNat ka), Int.neg (Int.ofNat kb), hb⟩)
                 ⟨Int.ofNat (Nat.add kb ka), Int.ofNat kb, Int.ofNat_ne_zero hkb⟩
      change Int.mul (Int.add (Int.mul Int.one (Int.neg (Int.ofNat kb)))
                              (Int.mul (Int.neg (Int.ofNat ka)) Int.one))
                     (Int.ofNat kb) =
             Int.mul (Int.ofNat (Nat.add kb ka))
                     (Int.mul Int.one (Int.neg (Int.ofNat kb)))
      rw [Int.one_mul, Int.mul_one]
      have h_neg_add : Int.add (Int.neg (Int.ofNat kb)) (Int.neg (Int.ofNat ka)) =
                       Int.neg (Int.ofNat (Nat.add kb ka)) := by
        rw [← Int.neg_add, Int.ofNat_add]
      rw [h_neg_add, Int.neg_mul, Int.mul_neg]
  · -- a = neg (ofNat ka), ka ≠ 0
    rcases Int.int_cases b with hb_zero | ⟨kb, hkb, rfl⟩ | ⟨kb, hkb, rfl⟩
    · exact absurd hb_zero hb
    · -- b = ofNat kb, kb ≠ 0
      refine ⟨Nat.one, ?_⟩
      show Pos (Quotient.mk ratSetoid (addPre ⟨Int.ofNat Nat.one, Int.one, one_ne_zero⟩
                                             (negPre ⟨Int.neg (Int.ofNat ka), Int.ofNat kb, Int.ofNat_ne_zero hkb⟩)))
      have h_sum_ne : Nat.add kb ka ≠ Nat.zero := by
        intro hz; exact hkb (Nat.add_eq_zero hz).1
      refine ⟨Nat.add kb ka, kb, h_sum_ne, hkb, ?_⟩
      apply Quotient.sound
      change Rel (addPre ⟨Int.one, Int.one, one_ne_zero⟩
                         ⟨Int.neg (Int.neg (Int.ofNat ka)), Int.ofNat kb, Int.ofNat_ne_zero hkb⟩)
                 ⟨Int.ofNat (Nat.add kb ka), Int.ofNat kb, Int.ofNat_ne_zero hkb⟩
      rw [Int.neg_neg]
      change Int.mul (Int.add (Int.mul Int.one (Int.ofNat kb))
                              (Int.mul (Int.ofNat ka) Int.one))
                     (Int.ofNat kb) =
             Int.mul (Int.ofNat (Nat.add kb ka)) (Int.mul Int.one (Int.ofNat kb))
      rw [Int.one_mul, Int.mul_one, ← Int.ofNat_add]
    · -- b = neg (ofNat kb), kb ≠ 0
      cases kb with
      | zero => exact absurd rfl hkb
      | succ j' =>
          refine ⟨Nat.succ ka, ?_⟩
          show Pos (Quotient.mk ratSetoid (addPre ⟨Int.ofNat (Nat.succ ka), Int.one, one_ne_zero⟩
                                                 (negPre ⟨Int.neg (Int.ofNat ka), Int.neg (Int.ofNat (Nat.succ j')), hb⟩)))
          have hj : Nat.succ j' ≠ Nat.zero := fun h => Nat.zero_ne_succ j' h.symm
          refine ⟨Nat.succ (Nat.mul (Nat.succ ka) j'), Nat.succ j',
                  (fun h => Nat.zero_ne_succ (Nat.mul (Nat.succ ka) j') h.symm),
                  hj, ?_⟩
          apply Quotient.sound
          change Rel (addPre ⟨Int.ofNat (Nat.succ ka), Int.one, one_ne_zero⟩
                             ⟨Int.neg (Int.neg (Int.ofNat ka)), Int.neg (Int.ofNat (Nat.succ j')), hb⟩)
                     ⟨Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j')), Int.ofNat (Nat.succ j'), Int.ofNat_ne_zero hj⟩
          rw [Int.neg_neg]
          change Int.mul (Int.add (Int.mul (Int.ofNat (Nat.succ ka)) (Int.neg (Int.ofNat (Nat.succ j'))))
                                  (Int.mul (Int.ofNat ka) Int.one))
                         (Int.ofNat (Nat.succ j')) =
                 Int.mul (Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j')))
                         (Int.mul Int.one (Int.neg (Int.ofNat (Nat.succ j'))))
          rw [Int.one_mul, Int.mul_one, Int.mul_neg]
          rw [← Int.ofNat_mul (Nat.succ ka) (Nat.succ j')]
          have h_add : Int.ofNat (Nat.mul (Nat.succ ka) (Nat.succ j')) =
                       Int.add (Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j'))) (Int.ofNat ka) := by
            rw [← Int.ofNat_add, nat_succ_mul_sub]
          rw [h_add]
          have h_sub_neg : Int.add (Int.neg (Int.add (Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j'))) (Int.ofNat ka)))
                                   (Int.ofNat ka) =
                           Int.neg (Int.ofNat (Nat.succ (Nat.mul (Nat.succ ka) j'))) := by
            rw [Int.neg_add, Int.add_assoc, Int.add_left_neg, Int.add_zero]
          rw [h_sub_neg, Int.neg_mul, Int.mul_neg]

theorem rat_trichotomy (q : Rat) : Pos q ∨ q = zero ∨ Pos (neg q) := by
  refine Quotient.inductionOn q (fun ⟨a, b, hb⟩ => ?_)
  rcases Int.int_cases a with ha_zero | ⟨ka, hka, rfl⟩ | ⟨ka, hka, rfl⟩
  · right; left
    subst ha_zero
    apply Quotient.sound
    change Rel ⟨Int.zero, b, hb⟩ ⟨Int.zero, Int.one, one_ne_zero⟩
    change Int.mul Int.zero Int.one = Int.mul Int.zero b
    rw [Int.zero_mul, Int.zero_mul]
  · rcases Int.int_cases b with hb_zero | ⟨kb, hkb, rfl⟩ | ⟨kb, hkb, rfl⟩
    · exact absurd hb_zero hb
    · left
      refine ⟨ka, kb, hka, hkb, ?_⟩
      rfl
    · right; right
      show Pos (Quotient.mk ratSetoid (negPre ⟨Int.ofNat ka, Int.neg (Int.ofNat kb), hb⟩))
      refine ⟨ka, kb, hka, hkb, ?_⟩
      apply Quotient.sound
      change Rel (negPre ⟨Int.ofNat ka, Int.neg (Int.ofNat kb), hb⟩)
                 ⟨Int.ofNat ka, Int.ofNat kb, Int.ofNat_ne_zero hkb⟩
      change Int.mul (Int.neg (Int.ofNat ka)) (Int.ofNat kb) =
             Int.mul (Int.ofNat ka) (Int.neg (Int.ofNat kb))
      rw [Int.neg_mul, Int.mul_neg]
  · rcases Int.int_cases b with hb_zero | ⟨kb, hkb, rfl⟩ | ⟨kb, hkb, rfl⟩
    · exact absurd hb_zero hb
    · right; right
      show Pos (Quotient.mk ratSetoid (negPre ⟨Int.neg (Int.ofNat ka), Int.ofNat kb, Int.ofNat_ne_zero hkb⟩))
      refine ⟨ka, kb, hka, hkb, ?_⟩
      apply Quotient.sound
      change Rel (negPre ⟨Int.neg (Int.ofNat ka), Int.ofNat kb, Int.ofNat_ne_zero hkb⟩)
                 ⟨Int.ofNat ka, Int.ofNat kb, Int.ofNat_ne_zero hkb⟩
      change Int.mul (Int.neg (Int.neg (Int.ofNat ka))) (Int.ofNat kb) =
             Int.mul (Int.ofNat ka) (Int.ofNat kb)
      rw [Int.neg_neg]
    · left
      refine ⟨ka, kb, hka, hkb, ?_⟩
      apply Quotient.sound
      change Rel ⟨Int.neg (Int.ofNat ka), Int.neg (Int.ofNat kb), hb⟩
                 ⟨Int.ofNat ka, Int.ofNat kb, Int.ofNat_ne_zero hkb⟩
      change Int.mul (Int.neg (Int.ofNat ka)) (Int.ofNat kb) =
             Int.mul (Int.ofNat ka) (Int.neg (Int.ofNat kb))
      rw [Int.neg_mul, Int.mul_neg]

theorem neg_sub (p q : Rat) : neg (sub q p) = sub p q := by
  calc
    neg (sub q p) = neg (add q (neg p)) := rfl
    _ = add (neg q) (neg (neg p)) := by rw [neg_add]
    _ = add (neg q) p := by rw [neg_neg]
    _ = add p (neg q) := by rw [add_comm]
    _ = sub p q := rfl

theorem sub_eq_zero_iff (p q : Rat) : sub q p = zero ↔ q = p := by
  constructor
  · intro h
    have h1 : add (sub q p) p = add zero p := congrArg (fun x => add x p) h
    rw [zero_add] at h1
    have h2 : add (sub q p) p = q := by
      calc
        add (sub q p) p = add (add q (neg p)) p := rfl
        _ = add q (add (neg p) p) := by rw [add_assoc]
        _ = add q zero := by rw [add_left_neg]
        _ = q := add_zero q
    rw [h2] at h1
    exact h1
  · intro h
    subst h
    exact sub_self _

/-- Rational order trichotomy: for any rationals `p` and `q`, either `p < q`, `p = q`, or `q < p`. -/
theorem rat_trichotomy_order (p q : Rat) : Lt p q ∨ p = q ∨ Lt q p := by
  rcases rat_trichotomy (sub q p) with hpos | hzero | hneg
  · left; exact hpos
  · right; left
    exact ((sub_eq_zero_iff p q).mp hzero).symm
  · right; right
    show Pos (sub p q)
    rw [← neg_sub]
    exact hneg

end Rat

end Foundations.PeanoN
