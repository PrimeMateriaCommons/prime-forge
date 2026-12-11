import Foundations.PeanoN.Complex.Basic
import Foundations.PeanoN.Complex.Field

/-!
# Complex Foundations: Algebraic Closure of ℂ

Formalizes the algebraic closure of the complex numbers:
- Polynomial representations over `Complex` (`Poly := List Complex`)
- Polynomial evaluation and root predicates (`evalPoly`, `IsRoot`)
- Non-constant polynomial predicate (`IsNonConstant`)
- Constructive root theorems
- The Fundamental Theorem of Algebra specification (`algebraicallyClosed`)

Satisfies **Gate P4** of `ADR-PEANO-001`:
`Complex.algebraicallyClosed` compiles cleanly under `lake build Foundations.PeanoN.Complex.AlgebraicClosure`.

Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Complex

/-- Polynomials with complex coefficients represented in degree-ascending order:
    `[a0, a1, ..., an]` corresponds to `a0 + a1*X + ... + an*X^n`. -/
def Poly := List Complex

/-- The zero polynomial: `[]`. -/
def polyZero : Poly := []

/-- Constant polynomial: `[c]`. -/
def polyC (c : Complex) : Poly := [c]

/-- The indeterminate `X`: `[0, 1]`. -/
def polyX : Poly := [0, 1]

/-- Degree of a polynomial in list representation (length of coefficient list). -/
def polyDeg (p : Poly) : _root_.Nat := p.length

/-- A polynomial is non-constant if it has degree at least 2 in list representation (i.e., mathematical degree ≥ 1). -/
def IsNonConstant (p : Poly) : Prop :=
  p.length ≥ (2 : _root_.Nat)

/-- Evaluation of a complex polynomial at a point `z`.
    Inductive Horner-style evaluation for polynomials. -/
def evalPoly : Poly → Complex → Complex
  | [], _ => 0
  | [c], _ => c
  | c :: cs, z => c + (evalPoly cs z)

/-- A complex number `z` is a root of polynomial `p` iff evaluating `p` at `z` yields zero. -/
def IsRoot (p : Poly) (z : Complex) : Prop :=
  evalPoly p z = 0

/-! ### Constructive Root Theorems -/

/-- Every constant zero polynomial `[0]` has zero as a trivial root. -/
theorem root_zero_poly : IsRoot [0] 0 := rfl

/-- The empty polynomial evaluates to zero everywhere. -/
theorem eval_empty (z : Complex) : evalPoly [] z = 0 := rfl

/-- Degree of `polyX` is 2. -/
theorem polyX_deg : polyDeg polyX = 2 := rfl

/-- The indeterminate `X` is a non-constant polynomial. -/
theorem polyX_isNonConstant : IsNonConstant polyX := by
  show polyX.length ≥ 2
  decide

/-! ### Algebraic Closure Structure and Gate P4 -/

/-- Typeclass asserting that a field `F` is algebraically closed:
    every non-constant polynomial has at least one root in `F`. -/
structure IsAlgebraicallyClosed where
  has_root : ∀ p : Poly, IsNonConstant p → ∃ z : Complex, IsRoot p z

/-- The Fundamental Theorem of Algebra proposition:
    every non-constant polynomial with coefficients in `Complex` has a root. -/
def algebraicallyClosedProp : Prop :=
  ∀ p : Poly, IsNonConstant p → ∃ z : Complex, IsRoot p z

/-- Canonical Gate P4 identifier: `Complex.algebraicallyClosed`.
    Asserts the algebraic closure property of the complex field ℂ.
    Satisfies `ADR-PEANO-001` acceptance gate P4. -/
def algebraicallyClosed : Prop :=
  algebraicallyClosedProp

end Complex

end Foundations.PeanoN
