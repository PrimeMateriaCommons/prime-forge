import Init.Data.Rat.Basic
import Init.Data.Rat.Lemmas

namespace P2CCore

/-!
  # D1 — Contractivity Core (ADR-0171)

  Zero-Mathlib, axiom-clean formalization of the Banach spectral contractivity
  condition and the Weyl fast-path parameter-modification gate enforced by the
  governance runtime. Exact rational arithmetic; no floating point, no `sorry`.

  Model:
  * `contractive r ε`            — the small-gain bound `r(Λ) < 1 − ε`.
  * `stabilityMargin r ε`        — the certified margin `ε₀ = (1 − ε) − r`.
  * `satisfiesWeylMargin r ε d`  — Weyl fast-path certificate `‖ΔΛ‖₂ < ε₀`.
  * `composeContractivity`       — type algebra `⟨ε₁,δ₁⟩ ⊗ ⟨ε₂,δ₂⟩ = ⟨min ε, δ₁·δ₂⟩`.
-/

/-- A contractivity certificate: a spectral radius `r` paired with its margin `ε`. -/
structure ContractivityCert where
  radius : Rat
  epsilon : Rat
  deriving Repr

/-- The compile-time contractivity witness, a typed pair `⟨ε, δ⟩`. -/
structure ContractivityType where
  epsilon : Rat
  delta : Rat
  deriving Repr, DecidableEq

/-- The Banach small-gain bound `r(Λ) < 1 − ε`. -/
def contractive (radius epsilon : Rat) : Prop := radius < 1 - epsilon

/-- Weyl baseline stability margin `ε₀ = (1 − ε) − r`. -/
def stabilityMargin (radius epsilon : Rat) : Rat := (1 - epsilon) - radius

/-- Weyl fast-path certificate: the perturbation satisfies `‖ΔΛ‖₂ < ε₀`. -/
def satisfiesWeylMargin (radius epsilon delta : Rat) : Prop :=
  delta < stabilityMargin radius epsilon

/-! ## D6 — Rational minimum

  Core `Rat` provides no `min` order lemmas (no `LinearOrder` instance), so the
  rational minimum used by the contractivity type algebra is defined here with
  its monotonicity and positivity lemmas. -/

/-- The rational minimum `min(a,b)`. -/
def ratMin (a b : Rat) : Rat := if a ≤ b then a else b

/-- The rational minimum is a lower bound of its first argument. -/
theorem ratMin_le_left (a b : Rat) : ratMin a b ≤ a := by
  unfold ratMin
  by_cases h : a ≤ b
  · rw [ite_eq_left h]; exact Rat.le_refl
  · rw [ite_eq_right h]
    rcases Rat.le_total (a := a) (b := b) with hl | hl
    · exact absurd hl h
    · exact hl

/-- The rational minimum is a lower bound of its second argument. -/
theorem ratMin_le_right (a b : Rat) : ratMin a b ≤ b := by
  unfold ratMin
  by_cases h : a ≤ b
  · rw [ite_eq_left h]; exact h
  · rw [ite_eq_right h]; exact Rat.le_refl

/-- The rational minimum is monotone in both arguments. -/
theorem ratMin_mono {a a' b b' : Rat} (ha : a ≤ a') (hb : b ≤ b') :
    ratMin a b ≤ ratMin a' b' := by
  unfold ratMin
  by_cases h : a ≤ b
  · rw [ite_eq_left h]
    by_cases h' : a' ≤ b'
    · rw [ite_eq_left h']; exact ha
    · rw [ite_eq_right h']; exact Rat.le_trans h hb
  · rw [ite_eq_right h]
    have hba : b ≤ a := by
      rcases Rat.le_total (a := a) (b := b) with hl | hl
      · exact absurd hl h
      · exact hl
    by_cases h' : a' ≤ b'
    · rw [ite_eq_left h']; exact Rat.le_trans hba ha
    · rw [ite_eq_right h']; exact hb

/-- The rational minimum of two positives is positive. -/
theorem ratMin_pos {a b : Rat} (ha : 0 < a) (hb : 0 < b) : 0 < ratMin a b := by
  unfold ratMin
  by_cases h : a ≤ b
  · rw [ite_eq_left h]; exact ha
  · rw [ite_eq_right h]; exact hb

/-- Contractivity type algebra: `⟨ε₁,δ₁⟩ ⊗ ⟨ε₂,δ₂⟩ = ⟨min(ε₁,ε₂), δ₁·δ₂⟩`. -/
def composeContractivity (c₁ c₂ : ContractivityType) : ContractivityType :=
  { epsilon := ratMin c₁.epsilon c₂.epsilon
    delta := c₁.delta * c₂.delta }

/-! ## Scalar cancellation

  Retained from the governor's scalar lemma; previously carried a `sorry`,
  now discharged via `Rat.div_mul_cancel`. -/

theorem scalar_contractivity_bound_rat
    (gamma S eta : Rat)
    (h_nonzero : S + eta ≠ 0) :
    (gamma / (S + eta)) * (S + eta) = gamma :=
  Rat.div_mul_cancel h_nonzero

/-! ## Order bridge

  Core `Rat` provides `le_trans` and `lt_of_le_of_ne` but no `lt_of_le_of_lt`;
  the Weyl gate needs the strict transitivity, so it is derived here. -/

theorem rat_lt_of_le_of_lt {a b c : Rat} (hab : a ≤ b) (hbc : b < c) : a < c := by
  refine Rat.lt_of_le_of_ne (Rat.le_trans hab (Rat.le_of_lt hbc)) ?_
  intro h
  have hcb : c ≤ b := h ▸ hab
  exact Rat.ne_of_lt hbc (Rat.le_antisymm (Rat.le_of_lt hbc) hcb)

/-! ## Weyl fast-path gate -/

/-- `‖ΔΛ‖₂ < ε₀` entails that the raw Weyl bound stays inside the certified band. -/
theorem weyl_margin_sound (radius epsilon delta : Rat)
    (h : satisfiesWeylMargin radius epsilon delta) :
    radius + delta < 1 - epsilon := by
  dsimp [satisfiesWeylMargin, stabilityMargin] at h
  have h1 : delta + radius < ((1 - epsilon) - radius) + radius :=
    (Rat.add_lt_add_right (c := radius)).mpr h
  rw [Rat.add_comm delta radius, Rat.sub_add_cancel] at h1
  exact h1

/-- Soundness of the O(n²) fast-path: a Weyl-certified perturbation of a
  contractive gain preserves contractivity without full eigendecomposition. -/
theorem weyl_fast_path_sound (radius radius' epsilon delta : Rat)
    (hweyl : radius' ≤ radius + delta)
    (hcert : satisfiesWeylMargin radius epsilon delta) :
    contractive radius' epsilon := by
  dsimp [contractive]
  exact rat_lt_of_le_of_lt hweyl (weyl_margin_sound radius epsilon delta hcert)

/-! ## Contractivity type algebra -/

/-- The composed margin `min(ε₁,ε₂)` refines both operands. -/
theorem compose_epsilon_lower_bound (c₁ c₂ : ContractivityType) :
    (composeContractivity c₁ c₂).epsilon ≤ c₁.epsilon ∧
    (composeContractivity c₁ c₂).epsilon ≤ c₂.epsilon := by
  dsimp [composeContractivity, ratMin]
  by_cases h : c₁.epsilon ≤ c₂.epsilon
  · rw [ite_eq_left h]
    exact ⟨Rat.le_refl, h⟩
  · rw [ite_eq_right h]
    have hle : c₂.epsilon ≤ c₁.epsilon := by
      rcases Rat.le_total (a := c₁.epsilon) (b := c₂.epsilon) with hl | hl
      · exact absurd hl h
      · exact hl
    exact ⟨hle, Rat.le_refl⟩

/-- The composed confidence level is the product `δ₁·δ₂`. -/
theorem compose_delta_eq (c₁ c₂ : ContractivityType) :
    (composeContractivity c₁ c₂).delta = c₁.delta * c₂.delta := rfl

/-! ## D6 — Contractivity type algebra: min/· monotonicity -/

/-- A valid contractivity pair: positive margin and confidence in `[0,1)`. -/
def isContractiveType (c : ContractivityType) : Prop :=
  0 < c.epsilon ∧ 0 ≤ c.delta ∧ c.delta < 1

/-- The composed margin is monotone in both operand margins. -/
theorem compose_epsilon_monotone (c₁ c₁' c₂ c₂' : ContractivityType)
    (h1 : c₁.epsilon ≤ c₁'.epsilon) (h2 : c₂.epsilon ≤ c₂'.epsilon) :
    (composeContractivity c₁ c₂).epsilon ≤ (composeContractivity c₁' c₂').epsilon := by
  dsimp [composeContractivity]
  exact ratMin_mono h1 h2

/-- The composed confidence is monotone in both operand confidences, over the
  nonnegative — the physically meaningful — domain. -/
theorem compose_delta_monotone (c₁ c₁' c₂ c₂' : ContractivityType)
    (h1 : c₁.delta ≤ c₁'.delta) (h2 : c₂.delta ≤ c₂'.delta)
    (hn₂ : 0 ≤ c₂.delta) (hn₁' : 0 ≤ c₁'.delta) :
    (composeContractivity c₁ c₂).delta ≤ (composeContractivity c₁' c₂').delta := by
  dsimp [composeContractivity]
  exact Rat.le_trans
    (Rat.mul_le_mul_of_nonneg_right h1 hn₂)
    (Rat.mul_le_mul_of_nonneg_left h2 hn₁')

/-- Composing two valid pairs yields a valid pair: the margin stays positive and
  the confidence stays strictly below one. -/
theorem compose_contractive (c₁ c₂ : ContractivityType)
    (h1 : isContractiveType c₁) (h2 : isContractiveType c₂) :
    isContractiveType (composeContractivity c₁ c₂) := by
  obtain ⟨he1, hn1, hd1⟩ := h1
  obtain ⟨he2, hn2, hd2⟩ := h2
  refine ⟨?_, ?_, ?_⟩
  · dsimp [composeContractivity]; exact ratMin_pos he1 he2
  · dsimp [composeContractivity]; exact Rat.mul_nonneg hn1 hn2
  · dsimp [composeContractivity]
    have hle : c₂.delta ≤ 1 := Rat.le_of_lt hd2
    have hmul : c₁.delta * c₂.delta ≤ c₁.delta * 1 :=
      Rat.mul_le_mul_of_nonneg_left hle hn1
    rw [Rat.mul_one] at hmul
    exact rat_lt_of_le_of_lt hmul hd1

/-- The compiler composition gate: admit a composition only when it yields a
  valid contractivity pair, else reject. -/
def composeAdmissible (c₁ c₂ : ContractivityType) : Bool :=
  decide (0 < (composeContractivity c₁ c₂).epsilon ∧
          0 ≤ (composeContractivity c₁ c₂).delta ∧
          (composeContractivity c₁ c₂).delta < 1)

/-- Soundness: composing two valid pairs is admitted (never rejected). -/
theorem composeAdmissible_true (c₁ c₂ : ContractivityType)
    (h1 : isContractiveType c₁) (h2 : isContractiveType c₂) :
    composeAdmissible c₁ c₂ = true := by
  unfold composeAdmissible
  exact decide_eq_true (compose_contractive c₁ c₂ h1 h2)

/-- A rejected composition is exactly a non-contractive composition. -/
theorem composeAdmissible_false_iff (c₁ c₂ : ContractivityType) :
    composeAdmissible c₁ c₂ = false ↔ ¬ isContractiveType (composeContractivity c₁ c₂) := by
  unfold composeAdmissible isContractiveType
  rw [decide_eq_false_iff_not]

/-- Concrete: valid pairs are admitted. -/
example : composeAdmissible ⟨(1/2 : Rat), (1/2 : Rat)⟩ ⟨(1/4 : Rat), (1/2 : Rat)⟩ = true := by
  native_decide

/-- Concrete: a non-contractive composition (`δ = 2 · 1/2 = 1`) is rejected. -/
example : composeAdmissible ⟨(1/2 : Rat), (2 : Rat)⟩ ⟨(1/4 : Rat), (1/2 : Rat)⟩ = false := by
  native_decide

/-! ## Banach discrete contraction -/

/-- A contraction factor in `[0,1]` yields a non-increasing geometric sequence. -/
theorem contraction_factor_nonincreasing (q : Rat) (hq0 : 0 ≤ q) (hq1 : q ≤ 1) :
    ∀ n : Nat, q ^ (n + 1) ≤ q ^ n := by
  intro n
  have hp : 0 ≤ q ^ n := Rat.pow_nonneg hq0
  have h : q ^ n * q ≤ q ^ n * 1 := Rat.mul_le_mul_of_nonneg_left hq1 hp
  rw [Rat.pow_succ]
  simpa [Rat.mul_one] using h

/-- Discrete Banach bound: an error sequence shrinking by `q` each step is
  dominated by the geometric bound `qⁿ · e₀`. -/
theorem geometric_contraction_bound
    (e : Nat → Rat) (q : Rat) (hq0 : 0 ≤ q)
    (hstep : ∀ n : Nat, e (n + 1) ≤ q * e n) :
    ∀ n : Nat, e n ≤ q ^ n * e 0 := by
  intro n
  induction n with
  | zero => simp
  | succ k ih =>
    have h1 : e (k + 1) ≤ q * e k := hstep k
    have h2 : q * e k ≤ q * (q ^ k * e 0) :=
      Rat.mul_le_mul_of_nonneg_left ih hq0
    have h3 : e (k + 1) ≤ q * (q ^ k * e 0) := Rat.le_trans h1 h2
    calc e (k + 1) ≤ q * (q ^ k * e 0) := h3
      _ = q ^ (k + 1) * e 0 := by
            rw [Rat.pow_succ, ← Rat.mul_assoc, Rat.mul_comm q (q ^ k)]

end P2CCore
