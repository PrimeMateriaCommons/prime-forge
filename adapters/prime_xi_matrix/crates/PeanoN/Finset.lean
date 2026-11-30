import Foundations.PeanoN.Finset.Basic
import Foundations.PeanoN.Finset.Induction
import Foundations.PeanoN.Finset.Powerset
import Foundations.PeanoN.Finset.Bind

/-!
# Combinatorics and Finite Sets (Finset) from Peano Foundations

Master entry point for constructive finite sets reconstructed from first principles
(zero Mathlib, zero `sorry`, zero undeclared axioms).

Satisfies **Phase P5** of `ADR-PEANO-001`:
1. `Finset`: constructive finite sets as lists without duplicate elements (`Basic.lean`).
2. Structural induction principle: `Finset.induction_on` (`Induction.lean`).
3. Powerset construction and cardinality theorem: `Finset.card_powerset : card (powerset s) = 2 ^ card s` (`Powerset.lean`).
4. Monadic bind and fold-based extremum operations: `bind`, `sup`, `inf` (`Bind.lean`).

Exported into `Foundations.PeanoN.Finset` namespace.
-/
