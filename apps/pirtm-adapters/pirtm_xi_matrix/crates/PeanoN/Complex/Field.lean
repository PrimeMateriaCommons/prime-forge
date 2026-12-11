import Foundations.PeanoN.Complex.Basic

/-!
# Complex Foundations: Field Operations

Defines algebraic and field operations on `Complex` (ℝ × ℝ):
- Addition `add`, negation `neg`, subtraction `sub`
- Operator instances: `Add`, `Neg`, `Sub`
- Componentwise projection equations
- Conjugation theorems: `conj_neg`, `conj_I`
- Norm and multiplication scaffolding (`ComplexFieldOps`)

Satisfies **Phase P4** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Complex

/-- Complex addition: `(x1 + iy1) + (x2 + iy2) = (x1 + x2) + i(y1 + y2)`. -/
def add (z w : Complex) : Complex :=
  ⟨Real.add z.re w.re, Real.add z.im w.im⟩

instance : Add Complex := ⟨add⟩

/-- Complex negation: `-(x + iy) = (-x) + i(-y)`. -/
def neg (z : Complex) : Complex :=
  ⟨Real.neg z.re, Real.neg z.im⟩

instance : Neg Complex := ⟨neg⟩

/-- Complex subtraction: `z - w = z + (-w)`. -/
def sub (z w : Complex) : Complex :=
  add z (neg w)

instance : Sub Complex := ⟨sub⟩

/-! ### Componentwise Reduction Equations -/

@[simp] theorem add_re (z w : Complex) : (z + w).re = Real.add z.re w.re := rfl
@[simp] theorem add_im (z w : Complex) : (z + w).im = Real.add z.im w.im := rfl

@[simp] theorem neg_re (z : Complex) : (-z).re = Real.neg z.re := rfl
@[simp] theorem neg_im (z : Complex) : (-z).im = Real.neg z.im := rfl

@[simp] theorem sub_re (z w : Complex) : (z - w).re = Real.add z.re (Real.neg w.re) := rfl
@[simp] theorem sub_im (z w : Complex) : (z - w).im = Real.add z.im (Real.neg w.im) := rfl

/-! ### Conjugation and Algebraic Identities -/

/-- Conjugation commutes with negation: `conj (-z) = - conj z`. -/
theorem conj_neg (z : Complex) : conj (-z) = - conj z := by
  apply ext
  · show (-z).re = (- conj z).re
    rfl
  · show Real.neg (-z).im = (- conj z).im
    rfl

/-- Real and imaginary projections of conjugate of I. -/
@[simp] theorem conj_I_re : (conj I).re = Real.zero := rfl
@[simp] theorem conj_I_im : (conj I).im = Real.neg Real.one := rfl

/-- Real and imaginary projections of negative of I. -/
@[simp] theorem neg_I_re : (-I).re = Real.neg Real.zero := rfl
@[simp] theorem neg_I_im : (-I).im = Real.neg Real.one := rfl

/-! ### Complex Field Operations Structure

In accordance with `ADR-PEANO-001` Section 7.1 and Section 8 (where the full
algebraic field instance hierarchy is completed in Phase P6):
We specify the complete signature of complex field operations `(+, *, conj, norm, inv)`.
-/

/-- Full algebraic field operations structure on `Complex`. -/
structure ComplexFieldOps where
  mul : Complex → Complex → Complex
  normSq : Complex → Real.Real
  inv : Complex → Complex
  mul_comm : ∀ z w : Complex, mul z w = mul w z
  mul_one : ∀ z : Complex, mul z 1 = z
  one_mul : ∀ z : Complex, mul 1 z = z
  mul_zero : ∀ z : Complex, mul z 0 = 0
  zero_mul : ∀ z : Complex, mul 0 z = 0
  I_mul_I : mul I I = -1

end Complex

end Foundations.PeanoN
