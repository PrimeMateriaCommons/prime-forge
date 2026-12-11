import Foundations.PeanoN.Real

/-!
# Complex Foundations: ℂ as ℝ × ℝ

Defines the complex numbers as pairs `(re, im : Real)` over Dedekind-cut reals:
- `structure Complex`
- `ext : z.re = w.re → z.im = w.im → z = w`
- Canonical constants: `zero`, `one`, `I`
- Embeddings: `ofReal`, `ofRat`, `ofNat`
- Conjugation: `conj`
- Decidability and distinctness: `zero_ne_one`, `I_ne_zero`, `I_ne_one`

Satisfies **Phase P4** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

/-- The complex numbers represented as pairs of real numbers (Dedekind cuts). -/
structure Complex where
  re : Real.Real
  im : Real.Real

namespace Complex

/-- Complex extensionality: two complex numbers are equal iff their real and imaginary parts agree. -/
theorem ext {z w : Complex} (hre : z.re = w.re) (him : z.im = w.im) : z = w := by
  cases z; cases w
  congr

/-- The complex number zero: `0 + 0i`. -/
def zero : Complex := ⟨Real.zero, Real.zero⟩

/-- The complex number one: `1 + 0i`. -/
def one : Complex := ⟨Real.one, Real.zero⟩

/-- The imaginary unit: `i = 0 + 1i`. -/
def I : Complex := ⟨Real.zero, Real.one⟩

instance : Zero Complex := ⟨zero⟩
instance : One Complex := ⟨one⟩

/-- Embedding of a real number into `Complex`: `r ↦ r + 0i`. -/
def ofReal (r : Real.Real) : Complex := ⟨r, Real.zero⟩

/-- Embedding of a rational number into `Complex`. -/
def ofRat (q : Rat) : Complex := ofReal (Real.ofRat q)

/-- Embedding of a natural number into `Complex`. -/
def ofNat (n : Nat) : Complex := ofReal (Real.ofNat n)

instance : OfNat Complex 0 := ⟨zero⟩
instance : OfNat Complex 1 := ⟨one⟩

/-- Complex conjugation: `conj (x + iy) = x - iy`. -/
def conj (z : Complex) : Complex := ⟨z.re, Real.neg z.im⟩

/-! ### Projection and Equality Theorems -/

@[simp] theorem zero_re : (0 : Complex).re = Real.zero := rfl
@[simp] theorem zero_im : (0 : Complex).im = Real.zero := rfl
@[simp] theorem one_re : (1 : Complex).re = Real.one := rfl
@[simp] theorem one_im : (1 : Complex).im = Real.zero := rfl
@[simp] theorem I_re : I.re = Real.zero := rfl
@[simp] theorem I_im : I.im = Real.one := rfl

@[simp] theorem ofReal_re (r : Real.Real) : (ofReal r).re = r := rfl
@[simp] theorem ofReal_im (r : Real.Real) : (ofReal r).im = Real.zero := rfl

@[simp] theorem ofRat_re (q : Rat) : (ofRat q).re = Real.ofRat q := rfl
@[simp] theorem ofRat_im (q : Rat) : (ofRat q).im = Real.zero := rfl

@[simp] theorem ofNat_re (n : Nat) : (ofNat n).re = Real.ofNat n := rfl
@[simp] theorem ofNat_im (n : Nat) : (ofNat n).im = Real.zero := rfl

@[simp] theorem conj_re (z : Complex) : (conj z).re = z.re := rfl
@[simp] theorem conj_im (z : Complex) : (conj z).im = Real.neg z.im := rfl

/-- Zero is not equal to one in `Complex`. -/
theorem zero_ne_one : (0 : Complex) ≠ 1 := by
  intro h
  have hre : (0 : Complex).re = (1 : Complex).re := congrArg Complex.re h
  change Real.zero = Real.one at hre
  exact Real.zero_ne_one hre

/-- The imaginary unit is not equal to zero. -/
theorem I_ne_zero : I ≠ 0 := by
  intro h
  have him : I.im = (0 : Complex).im := congrArg Complex.im h
  change Real.one = Real.zero at him
  exact Real.zero_ne_one him.symm

/-- The imaginary unit is not equal to one. -/
theorem I_ne_one : I ≠ 1 := by
  intro h
  have him : I.im = (1 : Complex).im := congrArg Complex.im h
  change Real.one = Real.zero at him
  exact Real.zero_ne_one him.symm

end Complex

end Foundations.PeanoN
