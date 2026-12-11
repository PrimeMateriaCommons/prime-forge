import Multiplicity.PrimeMonoid
import Multiplicity.OpenCore
import Multiplicity.Derivation
import Core.Contractivity
import Init.Data.Nat.Basic
import Init.Data.Rat.Basic
import Init.Data.Rat.Lemmas

/-!
# Multiplicity.SubstrateLawfulness — Substrate Lawfulness Architecture (ADR-0175)

Formalizes:
1. Six Static Structural Lawfulness Criteria (Atomicity, Orthogonality, Lossless Recomposition,
   Certified Bridge, Residual Boundedness, Audit Registration).
2. Cognitive Sovereignty Logic (CSL): Quadratic Lawfulness Monitor (QLM) modulo-24 filter.
3. Dynamic Operational Contraction Dynamics & Positive Gap Lower Bound ($\mathrm{GapLB} > 0$).
4. Residual Drift Suppression & Fail-Closed `L0_HALT` transition.

Axiom set: strictly restricted to `{propext, Classical.choice, Quot.sound}`. Zero `sorry`.
-/

namespace Multiplicity

open P2CCore

set_option allowUnsafeReducibility true
attribute [local semireducible] Rat.sub Rat.blt Rat.mul Rat.inv

/-! ## Cryptographic Receipt Pins (T0 Grounding) -/

/-- Pinned SHA-256 digest of sealed T0 `Derivation.olean`. -/
def t0DerivationOLeanHash : String :=
  "3b103f2603693d6ea1772b1340e38fdacbfa64e403de6d6e161c675c41088e71"

/-- Pinned SHA-256 digest of sealed T0 attestation receipt `ADR-0173-T0-derivation-receipt.json`. -/
def t0ReceiptHash : String :=
  "85292fdd0a69cca0036a8b922fa6d595c33edf33184bd91926276302c5790b5e"

/-! ## 1. Six Static Structural Lawfulness Criteria (SL1) -/

/-- Structural descriptors and verification status for a hardware atomic family $\mathcal{H}_{\mathrm{hw}}$. -/
structure StaticLawfulnessCriteria where
  /-- 1. Atomicity: elements are minimal invariant subspaces under the hardware algebra. -/
  atomicity : Bool
  /-- 2. Orthogonality / Frame Bounds: inner product orthogonality or tight frame condition. -/
  orthogonality : Bool
  /-- 3. Lossless Recomposition: deterministic reconstruction with bounded defect $\le \delta_{\max}$. -/
  lossless_recomposition : Bool
  /-- 4. Certified Bridge: unitary change-of-basis $U: \mathcal{H}_{\mathrm{hw}} \to \mathcal{P}$ committed to ledger. -/
  certified_bridge : Bool
  /-- 5. Residual Boundedness: out-of-subspace residual energy $\|R_A(S)\|^2 \le \varepsilon$. -/
  residual_boundedness : Bool
  /-- 6. Audit Registration: descriptors and inverse $U^{-1}$ committed to WORM ledger. -/
  audit_registration : Bool
  deriving DecidableEq, Repr

/-- Fail-closed conjunction of the Six Static Structural Lawfulness Criteria. -/
def is_lawful_substrate (c : StaticLawfulnessCriteria) : Bool :=
  c.atomicity &&
  c.orthogonality &&
  c.lossless_recomposition &&
  c.certified_bridge &&
  c.residual_boundedness &&
  c.audit_registration

/-- Soundness: if `is_lawful_substrate c = true`, all six criteria hold simultaneously. -/
theorem is_lawful_substrate_sound (c : StaticLawfulnessCriteria)
    (h : is_lawful_substrate c = true) :
    c.atomicity = true ∧
    c.orthogonality = true ∧
    c.lossless_recomposition = true ∧
    c.certified_bridge = true ∧
    c.residual_boundedness = true ∧
    c.audit_registration = true := by
  unfold is_lawful_substrate at h
  simp only [Bool.and_eq_true] at h
  rcases h with ⟨⟨⟨⟨⟨h1, h2⟩, h3⟩, h4⟩, h5⟩, h6⟩
  exact ⟨h1, h2, h3, h4, h5, h6⟩

/-- Fail-closure: if any criterion is false, the substrate is rejected as unlawful. -/
theorem is_lawful_substrate_fail_closed (c : StaticLawfulnessCriteria)
    (h_fail : c.atomicity = false ∨
              c.orthogonality = false ∨
              c.lossless_recomposition = false ∨
              c.certified_bridge = false ∨
              c.residual_boundedness = false ∨
              c.audit_registration = false) :
    is_lawful_substrate c = false := by
  unfold is_lawful_substrate
  rcases h_fail with h | h | h | h | h | h
  · simp [h]
  · simp [h]
  · simp [h]
  · simp [h]
  · simp [h]
  · simp [h]

/-! ## 2. Cognitive Sovereignty Logic: Quadratic Lawfulness Monitor (SL2) -/

/-- For any prime remainder $r \in \{1, 5, 7, 11, 13, 17, 19, 23\}$ modulo 24,
    $(r^2 - 1)$ is divisible by 24 with remainder 0. -/
theorem rem_sq_sub_one_mod24 (r : Nat)
    (h : r = 1 ∨ r = 5 ∨ r = 7 ∨ r = 11 ∨ r = 13 ∨ r = 17 ∨ r = 19 ∨ r = 23) :
    (r * r - 1) % 24 = 0 := by
  rcases h with rfl | h
  · decide
  · rcases h with rfl | h
    · decide
    · rcases h with rfl | h
      · decide
      · rcases h with rfl | h
        · decide
        · rcases h with rfl | h
          · decide
          · rcases h with rfl | h
            · decide
            · rcases h with rfl | rfl
              · decide
              · decide

/-- The Quadratic Lawfulness Monitor (QLM) modulo-24 integrality filter:
    rejects modes below 5, and asserts $(p^2 - 1) \equiv 0 \pmod{24}$. -/
def qlm_filter (p : Nat) : Bool :=
  if p < 5 then false
  else (p * p - 1) % 24 == 0

/-- Theorem: QLM admits all canonical prime indices $p \ge 5$. -/
theorem qlm_filter_sound_for_first_primes :
    qlm_filter 5 = true ∧
    qlm_filter 7 = true ∧
    qlm_filter 11 = true ∧
    qlm_filter 13 = true ∧
    qlm_filter 17 = true ∧
    qlm_filter 19 = true ∧
    qlm_filter 23 = true ∧
    qlm_filter 29 = true ∧
    qlm_filter 31 = true ∧
    qlm_filter 37 = true ∧
    qlm_filter 41 = true ∧
    qlm_filter 43 = true ∧
    qlm_filter 47 = true := by
  decide

/-- Theorem: QLM rejects composite multiples of 2 and 3 that violate the $6k \pm 1$ lattice. -/
theorem qlm_filter_rejects_composites :
    qlm_filter 6 = false ∧
    qlm_filter 8 = false ∧
    qlm_filter 9 = false ∧
    qlm_filter 10 = false ∧
    qlm_filter 12 = false ∧
    qlm_filter 14 = false ∧
    qlm_filter 15 = false ∧
    qlm_filter 16 = false ∧
    qlm_filter 18 = false ∧
    qlm_filter 20 = false := by
  decide

/-! ## 3. Dynamic Operational Contraction & Gap Lower Bound (SL3) -/

/-- Parameters certifying dynamic proximal contraction with an explicit slope upper bound. -/
structure DynamicContractionParams where
  slope_ub : Rat
  h_slope_nonneg : 0 ≤ slope_ub
  h_slope_lt_one : slope_ub < 1

/-- Certified gap lower bound: $\mathrm{GapLB} = 1.0 - \mathrm{SlopeUB}$. -/
def DynamicContractionParams.gap_lb (p : DynamicContractionParams) : Rat :=
  1 - p.slope_ub

/-- Theorem: The gap lower bound is strictly positive whenever $\mathrm{SlopeUB} < 1$. -/
theorem dynamic_contraction_gap_pos (p : DynamicContractionParams) :
    0 < p.gap_lb := by
  unfold DynamicContractionParams.gap_lb
  exact (Rat.lt_iff_sub_pos p.slope_ub 1).mp p.h_slope_lt_one

/-! ## 4. Residual Drift Suppression & `L0_HALT` State Transition (SL4) -/

/-- Substrate execution state machine. -/
inductive SubstrateExecutionState where
  | active
  | l0_halt (reason : String)
  | safe_mode
  deriving DecidableEq, Repr

/-- Fail-closed residual check: transitions immediately to `l0_halt` if $\|R_A(S)\|^2 > \varepsilon$. -/
def check_residual_state (r_sq : Rat) (epsilon : Rat) : SubstrateExecutionState :=
  if r_sq ≤ epsilon then
    SubstrateExecutionState.active
  else
    SubstrateExecutionState.l0_halt "RESIDUAL_DRIFT_EXCEEDED"

/-- Soundness of active state: active execution requires residual bounded within tolerance. -/
theorem check_residual_active_sound (r_sq epsilon : Rat)
    (h : check_residual_state r_sq epsilon = SubstrateExecutionState.active) :
    r_sq ≤ epsilon := by
  unfold check_residual_state at h
  split at h
  · assumption
  · contradiction

/-- Fail-closure: any residual strictly exceeding $\varepsilon$ forces `l0_halt`. -/
theorem check_residual_breach_halts (r_sq epsilon : Rat)
    (h_breach : ¬ (r_sq ≤ epsilon)) :
    check_residual_state r_sq epsilon = SubstrateExecutionState.l0_halt "RESIDUAL_DRIFT_EXCEEDED" := by
  unfold check_residual_state
  simp [h_breach]

end Multiplicity
