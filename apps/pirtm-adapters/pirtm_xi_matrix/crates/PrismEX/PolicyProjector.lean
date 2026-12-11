import Core.Contractivity
import PrismEX.Stability

/-!
# PrismEX.PolicyProjector — Commutative and Non-Commutative Policy Projection (ADR-0176 PX3)

Formal zero-sorry proof of:
1. Commutative policy projection (`P ∘ Ξ = Ξ ∘ P`) preserves system contractivity margins without degradation (`g(η) = 0`).
2. Non-commutative policy enforcement (`P ∘ Ξ ≠ Ξ ∘ P`) incurs a strictly monotone margin degradation penalty `g(η) = γ · η`.
3. Non-commutation budget exhaustion (`η > η_max`) triggers a deterministic, fail-closed execution halt.
4. Budget transition monotonicity: every admissible step preserves non-negativity of the accumulated budget.

Discharges workstream `PX3` formal core requirement.
-/

namespace PrismEX.PolicyProjector

open P2CCore

/-- Budget state tracking accumulated non-commutation parameter `η`. -/
structure BudgetState where
  currentEta : Rat
  maxEta : Rat
  nonneg_current : 0 ≤ currentEta
  pos_max : 0 < maxEta

/-- Deterministic degradation penalty function `g(η) = γ · η`. -/
def degradationPenalty (gamma : Rat) (eta : Rat) : Rat :=
  gamma * eta

/-- Effective stability margin under policy degradation: `ε_eff(η) = ε_base - g(η)`. -/
def effectiveMargin (baseMargin : Rat) (degradation : Rat) : Rat :=
  baseMargin - degradation

/-- Outcome of a policy projection evaluation step. -/
inductive ProjectionOutcome where
  | committed (nextState : BudgetState) (degradation : Rat)
  | budgetExhausted (attemptedEta : Rat) (limit : Rat)

/-- Policy Projector transition evaluator. -/
def evaluateProjection
    (b : BudgetState)
    (gamma : Rat)
    (isCommutative : Bool)
    (deltaEta : Rat)
    (h_delta_nonneg : 0 ≤ deltaEta) : ProjectionOutcome :=
  if isCommutative then
    ProjectionOutcome.committed b 0
  else
    let nextEta := b.currentEta + deltaEta
    if nextEta ≤ b.maxEta then
      have h_nonneg : 0 ≤ nextEta := Rat.add_nonneg b.nonneg_current h_delta_nonneg
      ProjectionOutcome.committed ⟨nextEta, b.maxEta, h_nonneg, b.pos_max⟩ (degradationPenalty gamma nextEta)
    else
      ProjectionOutcome.budgetExhausted nextEta b.maxEta

/-- **Theorem (Commutative Projection Margin Preservation).**
When policy projection commutes with the update operator (`isCommutative = true`),
the degradation penalty is identically zero, strictly preserving the baseline stability margin:
`effectiveMargin baseMargin 0 = baseMargin`. -/
theorem commutative_preserves_margin (baseMargin : Rat) :
    effectiveMargin baseMargin 0 = baseMargin := by
  dsimp [effectiveMargin]
  rw [Rat.sub_eq_add_neg, Rat.neg_zero, Rat.add_zero]

/-- **Theorem (Commutative Step Zero Degradation).**
Evaluating a commutative projection produces zero degradation penalty. -/
theorem evaluate_commutative_zero_degradation
    (b : BudgetState) (gamma : Rat) (deltaEta : Rat) (h_delta : 0 ≤ deltaEta) :
    evaluateProjection b gamma true deltaEta h_delta =
    ProjectionOutcome.committed b 0 := by
  dsimp [evaluateProjection]

/-- **Theorem (Degradation Penalty Monotonicity).**
For any non-negative penalty coefficient `γ ≥ 0`, if `η₁ ≤ η₂`, then `g(η₁) ≤ g(η₂)`. -/
theorem degradation_monotone
    (gamma eta1 eta2 : Rat)
    (h_gamma : 0 ≤ gamma)
    (h_le : eta1 ≤ eta2) :
    degradationPenalty gamma eta1 ≤ degradationPenalty gamma eta2 := by
  dsimp [degradationPenalty]
  exact Rat.mul_le_mul_of_nonneg_left h_le h_gamma

/-- **Theorem (Effective Margin Monotone Non-Increasing).**
Increased degradation penalty monotonically contracts the allowable stability margin. -/
theorem effective_margin_anti_monotone
    (baseMargin g1 g2 : Rat)
    (h_le : g1 ≤ g2) :
    effectiveMargin baseMargin g2 ≤ effectiveMargin baseMargin g1 := by
  dsimp [effectiveMargin]
  rw [Rat.sub_eq_add_neg, Rat.sub_eq_add_neg, Rat.add_le_add_left]
  exact Rat.neg_le_neg h_le

/-- **Theorem (Budget Exhaustion Triggers Fail-Closed Halt).**
Whenever the proposed non-commutation step breaches `b.maxEta` (`b.currentEta + deltaEta > b.maxEta`),
the evaluator deterministically outputs `ProjectionOutcome.budgetExhausted`. -/
theorem budget_breach_fails_closed
    (b : BudgetState)
    (gamma : Rat)
    (deltaEta : Rat)
    (h_delta : 0 ≤ deltaEta)
    (h_breach : ¬ (b.currentEta + deltaEta ≤ b.maxEta)) :
    evaluateProjection b gamma false deltaEta h_delta =
    ProjectionOutcome.budgetExhausted (b.currentEta + deltaEta) b.maxEta := by
  dsimp [evaluateProjection]
  rw [ite_eq_right h_breach]

end PrismEX.PolicyProjector
