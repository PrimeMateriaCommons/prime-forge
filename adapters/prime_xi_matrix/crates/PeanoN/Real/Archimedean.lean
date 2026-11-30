import Foundations.PeanoN.Real.Order

/-!
# Real Foundations: Archimedean Property

Proves that the real numbers satisfy the Archimedean property:
every real number is strictly bounded above by some natural number.

Satisfies Phase P3 acceptance criterion of ADR-PEANO-001:
`lake build Foundations.PeanoN.Real.Archimedean` compiles without sorry.

Zero Mathlib, zero `sorry`.
-/

namespace Foundations.PeanoN

namespace Real

/-- The Archimedean property for real numbers:
every real number is strictly bounded above by some natural number. -/
theorem archimedean (x : Real) : ∃ n : Nat, Lt x (ofNat n) := by
  rcases x.bounded_above with ⟨M, hM⟩
  rcases Rat.rat_archimedean M with ⟨n, hn⟩
  refine ⟨n, M, hn, hM⟩

end Real

end Foundations.PeanoN
