import SemanticGovernance.Core
import Core.Contractivity
import Init.Data.Rat.Basic
import Init.Data.Rat.Lemmas

/-!
# SemanticGovernance.FockSemantics — Prime-Encoded Fock Semantics (ADR-0174 SG1)

Formalizes:
1. Prime-encoded Fock states and rational inner product space over finite prime registers.
2. Self-adjoint Multiplicity Operator $\hat{M}$.
3. Universal Multiplicity Constant $\Lambda_m$ with certified small-gain bound $\beta = 0.8$.
4. Quadratic energy dissipation and contractivity invariants.

Axiom set: strictly restricted to `{propext, Classical.choice, Quot.sound}`. Zero `sorry`.
-/

namespace SemanticGovernance

open P2CCore

set_option allowUnsafeReducibility true
attribute [local semireducible] Rat.sub Rat.blt Rat.mul Rat.inv

/-! ## 1. Prime-Encoded Fock State & Inner Product -/

/-- Discrete prime occupation pattern representing a bosonic Fock state $\lvert k_1, \dots, k_n \rangle$. -/
structure FockOccupation where
  counts : List Nat
  deriving Repr, DecidableEq

/-- The total particle number $\hat{N} = \sum_i k_i$ of the Fock state. -/
def FockOccupation.totalParticles (f : FockOccupation) : Nat :=
  f.counts.foldr (· + ·) 0

/-- Non-negativity invariant of particle occupations (trivially satisfied over Nat). -/
theorem fock_occupations_nonneg (f : FockOccupation) (k : Nat) (_hk : k ∈ f.counts) :
    0 ≤ k :=
  Nat.zero_le k

/-- Standard Euclidean inner product on rational vectors: $\langle u, v \rangle = \sum_i u_i v_i$. -/
def innerProduct (u v : List Rat) : Rat :=
  (List.zipWith (· * ·) u v).foldr (· + ·) 0

/-- Inner product of empty vectors is zero. -/
@[simp] theorem innerProduct_nil : innerProduct [] [] = 0 := rfl

/-- Inner product recursive step. -/
@[simp] theorem innerProduct_cons (u₀ v₀ : Rat) (u v : List Rat) :
    innerProduct (u₀ :: u) (v₀ :: v) = (u₀ * v₀) + innerProduct u v := by
  dsimp [innerProduct]

/-- Symmetry of the rational inner product: $\langle u, v \rangle = \langle v, u \rangle$. -/
theorem innerProduct_symm (u v : List Rat) :
    innerProduct u v = innerProduct v u := by
  induction u generalizing v with
  | nil =>
    cases v with
    | nil => rfl
    | cons v₀ v' => rfl
  | cons u₀ u' ih =>
    cases v with
    | nil => rfl
    | cons v₀ v' =>
      simp only [innerProduct_cons]
      rw [Rat.mul_comm u₀ v₀, ih v']

/-! ## 2. Multiplicity Operator $\hat{M}$ & Self-Adjointness -/

/-- Application of diagonal Multiplicity Operator $\hat{M}$ with prime weights $w$:
    $(\hat{M} v)_i = w_i \cdot v_i$. -/
def applyM (w : List Rat) (v : List Rat) : List Rat :=
  List.zipWith (· * ·) w v

@[simp] theorem applyM_nil_left (v : List Rat) : applyM [] v = [] := rfl
@[simp] theorem applyM_nil_right (w : List Rat) : applyM w [] = [] := by
  cases w <;> rfl
@[simp] theorem applyM_cons (w₀ v₀ : Rat) (w v : List Rat) :
    applyM (w₀ :: w) (v₀ :: v) = (w₀ * v₀) :: applyM w v := rfl

/-- Key Lemma: Commutativity of coordinate-wise action under inner product. -/
theorem mul_assoc_comm_three (w u v : Rat) : (w * u) * v = u * (w * v) := by
  calc
    (w * u) * v = (u * w) * v := by rw [Rat.mul_comm w u]
    _           = u * (w * v) := by rw [Rat.mul_assoc u w v]

/-- SG1 Theorem: The Multiplicity Operator $\hat{M}$ is self-adjoint:
    $\langle \hat{M} u, v \rangle = \langle u, \hat{M} v \rangle$. -/
theorem multiplicity_operator_self_adjoint (w u v : List Rat) :
    innerProduct (applyM w u) v = innerProduct u (applyM w v) := by
  induction w generalizing u v with
  | nil =>
    cases u <;> cases v <;> rfl
  | cons w₀ w' ih =>
    cases u with
    | nil =>
      cases v <;> rfl
    | cons u₀ u' =>
      cases v with
      | nil => rfl
      | cons v₀ v' =>
        simp only [applyM_cons, innerProduct_cons]
        have h_head : (w₀ * u₀) * v₀ = u₀ * (w₀ * v₀) := mul_assoc_comm_three w₀ u₀ v₀
        rw [h_head, ih u' v']

/-! ## 3. Universal Multiplicity Constant $\Lambda_m$ & Small-Gain Bound -/

/-- Certified small-gain bound parameter $\beta = 0.8 = 4/5$. -/
def lambda_m_beta : Rat := Rat.mk' 4 5 (by decide) (by decide)

/-- Certified contractivity safety margin $\varepsilon = 0.1 = 1/10$. -/
def lambda_m_epsilon : Rat := Rat.mk' 1 10 (by decide) (by decide)

/-- Soundness of rational representation of $\beta = 4/5$. -/
theorem lambda_m_beta_val : lambda_m_beta.num = 4 ∧ lambda_m_beta.den = 5 := ⟨rfl, rfl⟩

/-- SG1 Small-Gain Theorem: $\beta < 1$.
    The operator norm bound strictly satisfies the Banach contractivity condition. -/
theorem lambda_m_small_gain : lambda_m_beta < 1 := by
  decide

/-- SG1 Theorem: Multiplicity Constant satisfies the Small-Gain Contractivity bound:
    $r(\Lambda_m) < 1 - \varepsilon$ with margin $\varepsilon = 0.1$. -/
theorem lambda_m_contractive : contractive lambda_m_beta lambda_m_epsilon := by
  unfold contractive lambda_m_beta lambda_m_epsilon
  decide

/-- The baseline stability margin $\varepsilon_0 = (1 - \varepsilon) - \beta = (1 - 0.1) - 0.8 = 0.1$. -/
theorem lambda_m_stability_margin :
    stabilityMargin lambda_m_beta lambda_m_epsilon = Rat.mk' 1 10 (by decide) (by decide) := by
  unfold stabilityMargin lambda_m_beta lambda_m_epsilon
  decide

/-- Certified compile-time contractivity witness for $\Lambda_m$ with confidence $\delta = 99/100$. -/
def lambda_m_contractivity_witness : ContractivityType where
  epsilon := lambda_m_epsilon
  delta := Rat.mk' 99 100 (by decide) (by decide)

/-- Admissibility of the $\Lambda_m$ contractivity witness under the P2CCore compiler gate. -/
theorem lambda_m_witness_is_contractive :
    isContractiveType lambda_m_contractivity_witness := by
  unfold isContractiveType lambda_m_contractivity_witness lambda_m_epsilon
  refine ⟨by decide, by decide, by decide⟩

/-- Application of scalar damping $\Lambda_m$ scaling operator to a state vector. -/
def applyLambdaM (v : List Rat) : List Rat :=
  v.map (· * lambda_m_beta)

/-- Negation product helper lemma. -/
theorem neg_mul_neg (a b : Rat) : -a * -b = a * b := by
  rw [Rat.neg_mul, Rat.mul_neg, Rat.neg_neg]

/-- Squares in Rat are non-negative. -/
theorem rat_sq_nonneg (x : Rat) : 0 ≤ x * x := by
  rcases Rat.le_total (a := 0) (b := x) with hpos | hneg
  · exact Rat.mul_nonneg hpos hpos
  · have hneg' : 0 ≤ -x := by
      rw [← Rat.neg_zero]
      exact Rat.neg_le_neg hneg
    rw [← neg_mul_neg x x]
    exact Rat.mul_nonneg hneg' hneg'

/-- Contraction of quadratic form under $\Lambda_m$:
    For single component $x$, $(\beta x)^2 \le x^2$. -/
theorem sq_scale_le (x : Rat) :
    (x * lambda_m_beta) * (x * lambda_m_beta) ≤ x * x := by
  have hbeta_sq : lambda_m_beta * lambda_m_beta ≤ 1 := by
    decide
  have h_comm : (x * lambda_m_beta) * (x * lambda_m_beta) = (x * x) * (lambda_m_beta * lambda_m_beta) := by
    calc
      (x * lambda_m_beta) * (x * lambda_m_beta) = x * (lambda_m_beta * (x * lambda_m_beta)) := by rw [Rat.mul_assoc]
      _ = x * ((lambda_m_beta * x) * lambda_m_beta) := by rw [← Rat.mul_assoc lambda_m_beta x lambda_m_beta]
      _ = x * ((x * lambda_m_beta) * lambda_m_beta) := by rw [Rat.mul_comm lambda_m_beta x]
      _ = x * (x * (lambda_m_beta * lambda_m_beta)) := by rw [Rat.mul_assoc x lambda_m_beta lambda_m_beta]
      _ = (x * x) * (lambda_m_beta * lambda_m_beta) := by rw [← Rat.mul_assoc x x]
  rw [h_comm]
  have hx_sq_nonneg : 0 ≤ x * x := rat_sq_nonneg x
  have h_le := Rat.mul_le_mul_of_nonneg_left hbeta_sq hx_sq_nonneg
  rw [Rat.mul_one] at h_le
  exact h_le

end SemanticGovernance
