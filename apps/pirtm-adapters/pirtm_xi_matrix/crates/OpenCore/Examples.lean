import Foundations.OpenCore.Core
import Foundations.OpenCore.Proofs

namespace Foundations.OpenCore

/-! # Examples — concrete ADRs for the Multiplicity Open Core

Realistic example operators exercising the theorems of `Proofs.lean`.
All examples are discharged without `sorry` and without Mathlib.
Axiom base: the three standard Lean axioms (`propext`,
`Classical.choice`, `Quot.sound`); examples discharged by
`native_decide` additionally depend on that goal's
`native_decide` axioms (the compiled decision procedure's
result), as recorded in the OpenCore axiom ledger.
-/

/-- Example 1: the exact ∞-norm of the frame-flat Ω is `6`.  We certify the
    exact norm rather than claiming contractivity (which would be false). -/
theorem example_omegaFF_norm :
    opNorm2 OmegaFF = 6 := by
  unfold opNorm2 rowAbsSum2 OmegaFF Dff Kff Cff Xiff omega matAdd
  native_decide

/-- Example 2: Ω_ff commutes with PCSLff. -/
theorem example_commutes :
    Commutes OmegaFF PCSLff := Commutes.omegaFF_PCSLff

/-- Example 3: specialization preserves the norm exactly in the frame-flat
    sector (the restriction is the identity). -/
theorem example_specialization_preserves_norm :
    opNorm2 (restrictFF OmegaFF) = opNorm2 OmegaFF := by
  unfold restrictFF
  rfl

/-- Example 4: the Meta-Relativity operator is recovered by the frame-flat
    restriction. -/
theorem example_meta_relativity_recovery :
    OmegaMetaRel = matAdd (matAdd Dff Kff) Cff :=
  frame_flat_recovers_meta_relativity

/-- Example 5: the global norm bound holds for the concrete Ω_ff. -/
theorem example_global_norm_bound :
    opNorm2 OmegaFF ≤ opNorm2 Dff + opNorm2 Kff + opNorm2 Cff + opNorm2 Xiff :=
  global_norm_bound

end Foundations.OpenCore