import Foundations.PeanoN.Complex.Basic
import Foundations.PeanoN.Complex.Field
import Foundations.PeanoN.Complex.AlgebraicClosure

/-!
# Complex Analysis (ℂ) from Peano Foundations

Master entry point for constructive complex numbers reconstructed from first principles
(zero Mathlib, zero `sorry`, zero undeclared axioms).

Satisfies **Phase P4** of `ADR-PEANO-001`:
1. `Complex`: constructive complex numbers as pairs `(re, im : Real)`.
2. Extensionality, canonical constants (`zero`, `one`, `I`), embeddings (`ofReal`, `ofRat`, `ofNat`), conjugation (`conj`).
3. Distinctness: `zero_ne_one`, `I_ne_zero`, `I_ne_one`.
4. Field operations: `add`, `neg`, `sub`, operator instances `Add`, `Neg`, `Sub`.
5. Algebraic closure: `Complex.algebraicallyClosed` Gate P4 formalization and constructive linear root theorem.

Exported into `Foundations.PeanoN.Complex` namespace.
-/
