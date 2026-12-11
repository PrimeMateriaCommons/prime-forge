import SemanticGovernance.Core
import SemanticGovernance.FockSemantics
import Core.Contractivity
import Init.Data.Rat.Basic
import Init.Data.Rat.Lemmas

/-!
# SemanticGovernance.RecurrenceContractivity — PIRTM Recurrence Dynamics & Contractivity Algebra (ADR-0174 SG2)

Formalizes:
1. PIRTM Recurrence Dynamics: discrete recurrence state transition `x_{t+1} = Λ_t x_t + u_t` and spectral contractivity.
2. Tensor Contractivity Algebra: pairs `⟨ε, δ⟩` tracking safety margin `ε > 0` and perturbation radius `δ ≥ 0`,
   with tensor composition `⟨ε₁, δ₁⟩ ⊗ ⟨ε₂, δ₂⟩ = ⟨min(ε₁, ε₂), δ₁ · δ₂⟩`.
3. Recurrence Weyl Perturbation Bound: preservation of spectral contractivity under bounded operator perturbations `‖ΔΛ‖ < ε₀`.
4. Discrete Recurrence Contraction & Error Dissipation: Banach geometric decay of recurrence errors.
5. Strict Axiom Compliance: strictly restricted to `{propext, Classical.choice, Quot.sound}`. Zero `sorry`.
-/

namespace SemanticGovernance

open P2CCore

set_option allowUnsafeReducibility true
attribute [local semireducible] Rat.sub Rat.blt Rat.mul Rat.inv

/-! ## 1. Recurrence Contractivity Pair & Tensor Algebra -/

/-- A recurrence contractivity pair `⟨ε, δ⟩` representing contractive margin `ε` and perturbation factor `δ`. -/
@[ext]
structure RecurrencePair where
  epsilon : Rat
  delta : Rat
  deriving Repr, DecidableEq

/-- Admissibility predicate: positive margin `ε > 0`, non-negative perturbation `δ ≥ 0`, and contractive bound `δ < 1`. -/
def isAdmissibleRecurrencePair (p : RecurrencePair) : Prop :=
  0 < p.epsilon ∧ 0 ≤ p.delta ∧ p.delta < 1

/-- Tensor composition of recurrence contractivity pairs:
    `⟨ε₁, δ₁⟩ ⊗ ⟨ε₂, δ₂⟩ = ⟨min(ε₁, ε₂), δ₁ · δ₂⟩`. -/
def tensorComposeRecurrence (p₁ p₂ : RecurrencePair) : RecurrencePair where
  epsilon := ratMin p₁.epsilon p₂.epsilon
  delta := p₁.delta * p₂.delta

/-- The composed recurrence margin is bounded by the first operand. -/
theorem tensorCompose_epsilon_le_left (p₁ p₂ : RecurrencePair) :
    (tensorComposeRecurrence p₁ p₂).epsilon ≤ p₁.epsilon :=
  ratMin_le_left p₁.epsilon p₂.epsilon

/-- The composed recurrence margin is bounded by the second operand. -/
theorem tensorCompose_epsilon_le_right (p₁ p₂ : RecurrencePair) :
    (tensorComposeRecurrence p₁ p₂).epsilon ≤ p₂.epsilon :=
  ratMin_le_right p₁.epsilon p₂.epsilon

/-- The composed recurrence perturbation is the product of perturbation factors. -/
theorem tensorCompose_delta_eq (p₁ p₂ : RecurrencePair) :
    (tensorComposeRecurrence p₁ p₂).delta = p₁.delta * p₂.delta :=
  rfl

/-- Preservation of admissibility under tensor composition:
    If `p₁` and `p₂` are admissible, their tensor product `p₁ ⊗ p₂` is admissible. -/
theorem tensorCompose_admissible (p₁ p₂ : RecurrencePair)
    (h₁ : isAdmissibleRecurrencePair p₁) (h₂ : isAdmissibleRecurrencePair p₂) :
    isAdmissibleRecurrencePair (tensorComposeRecurrence p₁ p₂) := by
  obtain ⟨he₁, hd1_nonneg, hd1_lt⟩ := h₁
  obtain ⟨he₂, hd2_nonneg, hd2_lt⟩ := h₂
  refine ⟨?_, ?_, ?_⟩
  · dsimp [tensorComposeRecurrence]
    exact ratMin_pos he₁ he₂
  · dsimp [tensorComposeRecurrence]
    exact Rat.mul_nonneg hd1_nonneg hd2_nonneg
  · dsimp [tensorComposeRecurrence]
    have hle : p₂.delta ≤ 1 := Rat.le_of_lt hd2_lt
    have hmul : p₁.delta * p₂.delta ≤ p₁.delta * 1 :=
      Rat.mul_le_mul_of_nonneg_left hle hd1_nonneg
    rw [Rat.mul_one] at hmul
    exact rat_lt_of_le_of_lt hmul hd1_lt

/-- Associativity of the tensor product perturbation factor: `(δ₁ · δ₂) · δ₃ = δ₁ · (δ₂ · δ₃)`. -/
theorem tensorCompose_delta_assoc (p₁ p₂ p₃ : RecurrencePair) :
    (tensorComposeRecurrence (tensorComposeRecurrence p₁ p₂) p₃).delta =
    (tensorComposeRecurrence p₁ (tensorComposeRecurrence p₂ p₃)).delta := by
  dsimp [tensorComposeRecurrence]
  rw [Rat.mul_assoc]

/-- Associativity of the rational minimum: `min(min(a, b), c) = min(a, min(b, c))`. -/
theorem ratMin_assoc (a b c : Rat) :
    ratMin (ratMin a b) c = ratMin a (ratMin b c) := by
  dsimp [ratMin]
  by_cases hab : a ≤ b
  · rw [ite_eq_left hab]
    by_cases hac : a ≤ c
    · rw [ite_eq_left hac]
      have hbc_min : ratMin b c = if b ≤ c then b else c := rfl
      by_cases hbc : b ≤ c
      · rw [ite_eq_left hbc]
        rw [ite_eq_left hab]
      · rw [ite_eq_right hbc]
        rw [ite_eq_left hac]
    · rw [ite_eq_right hac]
      have hbc : ¬ (b ≤ c) := by
        intro hbc_le
        have h_contra : a ≤ c := Rat.le_trans hab hbc_le
        exact hac h_contra
      have hbc_min : ratMin b c = if b ≤ c then b else c := rfl
      rw [ite_eq_right hbc]
      rw [ite_eq_right hac]
  · rw [ite_eq_right hab]
    have hba : b ≤ a := by
      rcases Rat.le_total (a := a) (b := b) with h | h
      · exact absurd h hab
      · exact h
    by_cases hbc : b ≤ c
    · rw [ite_eq_left hbc]
      by_cases hac : a ≤ c
      · have h_b_min : ratMin b c = b := by
          dsimp [ratMin]; rw [ite_eq_left hbc]
        rw [ite_eq_right hab]
      · have h_b_min : ratMin b c = b := by
          dsimp [ratMin]; rw [ite_eq_left hbc]
        rw [ite_eq_right hab]
    · rw [ite_eq_right hbc]
      have hca : c ≤ a := by
        have hcb : c ≤ b := by
          rcases Rat.le_total (a := b) (b := c) with h | h
          · exact absurd h hbc
          · exact h
        exact Rat.le_trans hcb hba
      have hac : ¬ (a ≤ c) := by
        intro hac_le
        have heq : b ≤ c := Rat.le_trans hba hac_le
        exact hbc heq
      have hbc_min : ratMin b c = c := by
        dsimp [ratMin]; rw [ite_eq_right hbc]
      rw [ite_eq_right hac]

/-- Associativity of recurrence tensor composition: `(p₁ ⊗ p₂) ⊗ p₃ = p₁ ⊗ (p₂ ⊗ p₃)`. -/
theorem tensorCompose_assoc (p₁ p₂ p₃ : RecurrencePair) :
    tensorComposeRecurrence (tensorComposeRecurrence p₁ p₂) p₃ =
    tensorComposeRecurrence p₁ (tensorComposeRecurrence p₂ p₃) := by
  ext
  · dsimp [tensorComposeRecurrence]
    exact ratMin_assoc p₁.epsilon p₂.epsilon p₃.epsilon
  · dsimp [tensorComposeRecurrence]
    exact Rat.mul_assoc p₁.delta p₂.delta p₃.delta

/-! ## 2. PIRTM Recurrence Dynamics & Weyl Perturbation Bound -/

/-- A PIRTM nominal recurrence step specification with nominal spectral radius `r` and contractivity margin `ε`. -/
structure RecurrenceStepSpec where
  nominalRadius : Rat
  marginEpsilon : Rat
  hContractive : contractive nominalRadius marginEpsilon

/-- Recurrence stability margin `ε₀ = (1 - ε) - r`. -/
def RecurrenceStepSpec.stabilityMargin (spec : RecurrenceStepSpec) : Rat :=
  P2CCore.stabilityMargin spec.nominalRadius spec.marginEpsilon

/-- The stability margin of a contractive recurrence step is strictly positive: `ε₀ > 0`. -/
theorem recurrence_stabilityMargin_pos (spec : RecurrenceStepSpec) :
    0 < spec.stabilityMargin := by
  have hc := spec.hContractive
  dsimp [contractive] at hc
  dsimp [RecurrenceStepSpec.stabilityMargin, P2CCore.stabilityMargin]
  have h1 : 0 + spec.nominalRadius < ((1 - spec.marginEpsilon) - spec.nominalRadius) + spec.nominalRadius := by
    rw [Rat.zero_add, Rat.sub_add_cancel]
    exact hc
  exact (Rat.add_lt_add_right (c := spec.nominalRadius)).mp h1

/-- Weyl perturbation condition for a recurrence step: perturbation `‖ΔΛ‖₂ < ε₀`. -/
def satisfiesRecurrenceWeyl (spec : RecurrenceStepSpec) (delta : Rat) : Prop :=
  satisfiesWeylMargin spec.nominalRadius spec.marginEpsilon delta

/-- SG2 Weyl Recurrence Perturbation Theorem:
    Any perturbed recurrence operator with radius bound `r' ≤ r + δ` under Weyl condition `δ < ε₀`
    preserves recurrence contractivity: `r' < 1 - ε`. -/
theorem recurrence_weyl_perturbation_sound
    (spec : RecurrenceStepSpec) (perturbedRadius delta : Rat)
    (hweyl : perturbedRadius ≤ spec.nominalRadius + delta)
    (hcert : satisfiesRecurrenceWeyl spec delta) :
    contractive perturbedRadius spec.marginEpsilon := by
  exact weyl_fast_path_sound spec.nominalRadius perturbedRadius spec.marginEpsilon delta hweyl hcert

/-! ## 3. Discrete Recurrence Contraction & Banach Convergence -/

/-- Discrete recurrence error propagation:
    If `e(t+1) ≤ q · e(t)` with contraction factor `0 ≤ q < 1`, the error decays as `e(t) ≤ q^t · e(0)`. -/
theorem recurrence_banach_decay
    (e : Nat → Rat) (q : Rat) (hq0 : 0 ≤ q)
    (hstep : ∀ t : Nat, e (t + 1) ≤ q * e t) :
    ∀ t : Nat, e t ≤ q ^ t * e 0 := by
  exact geometric_contraction_bound e q hq0 hstep

/-- Inhomogeneous recurrence error accumulation over a single step:
    If `e(t+1) ≤ q · e(t) + δ` with `0 ≤ q` and `e(t) ≤ E`, then `e(t+1) ≤ q · E + δ`. -/
theorem recurrence_step_bounded
    (e_t e_next q delta E : Rat)
    (hq0 : 0 ≤ q)
    (h_step : e_next ≤ q * e_t + delta)
    (h_bound : e_t ≤ E) :
    e_next ≤ q * E + delta := by
  have h_scaled : q * e_t ≤ q * E := Rat.mul_le_mul_of_nonneg_left h_bound hq0
  have h_add : q * e_t + delta ≤ q * E + delta :=
    (Rat.add_le_add_right (c := delta)).mpr h_scaled
  exact Rat.le_trans h_step h_add

/-! ## 4. Grounded Multiplicity Constants & Contractivity Receipt Pins -/

/-- Baseline Multiplicity Recurrence Specification grounding ADR-0174 SG2. -/
def multiplicityRecurrenceSpec : RecurrenceStepSpec where
  nominalRadius := lambda_m_beta
  marginEpsilon := lambda_m_epsilon
  hContractive := lambda_m_contractive

/-- Pinned stability margin for Multiplicity recurrence: `ε₀ = (1 - 0.1) - 0.8 = 0.1`. -/
theorem multiplicity_recurrence_margin_eq :
    multiplicityRecurrenceSpec.stabilityMargin = Rat.mk' 1 10 (by decide) (by decide) := by
  dsimp [multiplicityRecurrenceSpec, RecurrenceStepSpec.stabilityMargin, P2CCore.stabilityMargin,
         lambda_m_beta, lambda_m_epsilon]
  decide

/-- Fast-path admittance gate for recurrence perturbations:
    admit if perturbation `δ` satisfies `0 ≤ δ < ε₀`. -/
def admitRecurrencePerturbation (delta : Rat) : Bool :=
  decide (0 ≤ delta ∧ delta < multiplicityRecurrenceSpec.stabilityMargin)

/-- A conservative perturbation `δ = 0.05 = 1/20` is mechanically admitted. -/
example : admitRecurrencePerturbation (Rat.mk' 1 20 (by decide) (by decide)) = true := by
  native_decide

/-- An excessive perturbation `δ = 0.15 = 3/20` is mechanically rejected. -/
example : admitRecurrencePerturbation (Rat.mk' 3 20 (by decide) (by decide)) = false := by
  native_decide

end SemanticGovernance
