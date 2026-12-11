import Foundations.OpenCore.Core
import Foundations.OpenCore.Proofs

namespace Foundations.OpenCore

/-! # Test harness for the Multiplicity Open Core

Seven examples exercising every theorem of
`Foundations.OpenCore.Proofs`.  Zero `sorry`, zero Mathlib.
Axiom base: the three standard Lean axioms (`propext`,
`Classical.choice`, `Quot.sound`); tests discharged by
`native_decide` additionally depend on that goal's
`native_decide` axioms (see the OpenCore axiom ledger).
-/

/-- Test 1: commutation invariant holds for the concrete frame-flat Ω. -/
theorem test_commutation_invariant :
    commutator OmegaFF PCSLff = fun _ _ => (0 : Rat) :=
  commutation_invariant

/-- Test 2: Ω_ff commutes with PCSLff. -/
theorem test_commutes_omegaFF_PCSLff :
    Commutes OmegaFF PCSLff := Commutes.omegaFF_PCSLff

/-- Test 3: the global norm bound holds. -/
theorem test_global_norm_bound :
    opNorm2 OmegaFF ≤ opNorm2 Dff + opNorm2 Kff + opNorm2 Cff + opNorm2 Xiff :=
  global_norm_bound

/-- Test 4: specialization preserves commutation. -/
theorem test_specialization_commutes (A B : BundleOperator 2) (h : Commutes A B) :
    Commutes (restrictFF A) (restrictFF B) :=
  specialization_commutes A B h

/-- Test 5: specialization does not increase the norm. -/
theorem test_specialization_norm_bounded :
    opNorm2 (restrictFF OmegaFF) ≤ opNorm2 OmegaFF :=
  specialization_norm_bounded

/-- Test 6: Banach fixed-point certificate (non-negativity of the geometric
     decay bound). -/
theorem test_banach_nonneg (γ : Rat) (hγ : 0 ≤ γ ∧ γ < 1) (ψ₀ ψstar : Rat) (n : Nat) :
    0 ≤ (ψ₀ - ψstar).abs * γ ^ n :=
  banach_fixed_point_unique γ hγ ψ₀ ψstar n

/-- Test 7: frame-flat sector recovers Meta-Relativity. -/
theorem test_frame_flat_recovers_meta_relativity :
    OmegaMetaRel = matAdd (matAdd Dff Kff) Cff :=
  frame_flat_recovers_meta_relativity

end Foundations.OpenCore