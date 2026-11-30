import Multiplicity.CoreOperator
import Core.Contractivity

/-!
# Multiplicity·NormBounds — Operator norm bounds & Banach contraction (ADR-0172 M4)

Formalizes the two analytic statements of the Core Multiplicity Operator
(`docs/adr/Multiplicity_Open_Core_and_the_Core_Multiplicity_Operator.pdf`, §5.2–5.3):

* **Global norm bound** (Theorem 5.3): from the block decomposition
  `Ω = D_σ + K_{α,h} + C + Ξ` and the triangle inequality,
  `‖Ω‖ ≤ |σ| + ‖ĥ‖_{L¹} + ‖m‖_{L∞}‖φ‖_{L∞} + r(Ξ)`.
* **Banach contraction certificate** (Theorem 5.2): a contraction factor
  `γ = sup_t ‖I − λ_t L‖ < 1` yields geometric decay of the iteration error
  (`‖e_n‖ ≤ γⁿ ‖e_0‖`) and uniqueness of the fixed point.

The norm bound is proved for any **subadditive** operator norm `norm : End N d → Int`
(a finite, exact integer surrogate for the operator norm on the truncated
prime-graded bundle), with the four block norms supplied as hypotheses. The
geometric convergence theorem reuses the zero-mathlib discrete Banach
construction `P2CCore.geometric_contraction_bound` (`Core/Contractivity.lean`).

Governing artifacts:
* `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M4)
* `lean/Multiplicity/CoreOperator.lean` (M3 operator decomposition)
-/

namespace Multiplicity

/-! ## Section: the absolute-value norm on `Int` -/

/-- The absolute value `|x|` of an integer, as an `Int`. -/
def absI (x : Int) : Int := if x < 0 then -x else x

/-- The integer absolute value is nonnegative. -/
theorem absI_nonneg (x : Int) : 0 ≤ absI x := by
  unfold absI
  by_cases h : x < 0
  · rw [ite_eq_left h]; exact Int.neg_nonneg.mpr (Int.le_of_lt h)
  · rw [ite_eq_right h]; exact Int.le_of_not_gt h

/-- `|x| = x` for nonnegative `x`. -/
theorem absI_of_nonneg {x : Int} (h : 0 ≤ x) : absI x = x := by
  unfold absI; rw [ite_eq_right (Int.not_lt.mpr h)]

/-- `|σ|` is a valid value for the `D_σ` block norm. -/
theorem absI_zero : absI 0 = 0 := absI_of_nonneg (Int.le_refl 0)

/-! ## Section: triangle-inequality norm bound (Theorem 5.3)

`operatorNormBound` is the right-hand side
`|σ| + ‖ĥ‖_{L¹} + ‖m‖_{L∞}‖φ‖_{L∞} + r(Ξ)`. `omega_norm_bound` proves the
triangle inequality along the block decomposition `Ω = D_σ + K_{α,h} + C + Ξ`. -/

/-- The computed block-sum norm bound
`|σ| + ‖ĥ‖_{L¹} + ‖m‖_{L∞}‖φ‖_{L∞} + r(Ξ)`. -/
def operatorNormBound (sigmaNorm couplingNorm sieveNorm xiRadius : Int) : Int :=
  ((sigmaNorm + couplingNorm) + sieveNorm) + xiRadius

/-- **Theorem 5.3 (Global Norm Bound).** For any subadditive operator norm `norm`,
the norm of `Ω = D_σ + K_{α,h} + C + Ξ` is bounded by the sum of the four block
norms. Setting `sigmaNorm = |σ|`, `couplingNorm = ‖ĥ‖_{L¹}`,
`sieveNorm = ‖m‖_{L∞}‖φ‖_{L∞}`, and `xiRadius = r(Ξ)` gives the specification
bound. -/
theorem omega_norm_bound {N d : Nat} (norm : End N d → Int)
    (hsub : ∀ X Y : End N d, norm (addOp X Y) ≤ norm X + norm Y)
    (sigma kappa xi : Fin N → Int) (G : FibreLinear d)
    (sigmaNorm couplingNorm sieveNorm xiRadius : Int)
    (hD : norm (primeScalar sigma) ≤ sigmaNorm)
    (hK : norm (primeScalar kappa) ≤ couplingNorm)
    (hC : norm (lift G) ≤ sieveNorm)
    (hXi : norm (primeScalar xi) ≤ xiRadius) :
    norm (Omega sigma kappa xi G) ≤
      operatorNormBound sigmaNorm couplingNorm sieveNorm xiRadius := by
  unfold Omega operatorNormBound
  have s1 : norm (addOp (primeScalar sigma) (primeScalar kappa)) ≤
      sigmaNorm + couplingNorm :=
    Int.le_trans (hsub _ _) (Int.add_le_add hD hK)
  have s2 : norm (addOp (addOp (primeScalar sigma) (primeScalar kappa)) (lift G)) ≤
      (sigmaNorm + couplingNorm) + sieveNorm :=
    Int.le_trans (hsub _ _) (Int.add_le_add s1 hC)
  have s3 : norm (addOp (addOp (addOp (primeScalar sigma) (primeScalar kappa)) (lift G))
        (primeScalar xi)) ≤
      ((sigmaNorm + couplingNorm) + sieveNorm) + xiRadius :=
    Int.le_trans (hsub _ _) (Int.add_le_add s2 hXi)
  exact s3

/-- The specification-shaped corollary: the computed bound uses `|σ|`,
`‖ĥ‖_{L¹}`, `‖m‖_{L∞}‖φ‖_{L∞}`, and `r(Ξ)`. -/
theorem omega_spec_norm_bound {N d : Nat} (norm : End N d → Int)
    (hsub : ∀ X Y : End N d, norm (addOp X Y) ≤ norm X + norm Y)
    (sigma kappa xi : Fin N → Int) (G : FibreLinear d)
    (sigmaNorm hL1 mLinf phiLinf xiRadius : Int)
    (hD : norm (primeScalar sigma) ≤ sigmaNorm)
    (hK : norm (primeScalar kappa) ≤ hL1)
    (hC : norm (lift G) ≤ mLinf * phiLinf)
    (hXi : norm (primeScalar xi) ≤ xiRadius) :
    norm (Omega sigma kappa xi G) ≤
      sigmaNorm + hL1 + mLinf * phiLinf + xiRadius :=
  omega_norm_bound norm hsub sigma kappa xi G sigmaNorm hL1
    (mLinf * phiLinf) xiRadius hD hK hC hXi

/-! ## Section: Banach contraction certificate (Theorem 5.2)

A contraction on an `α`-indexed metric `dist : α → α → Rat` with factor `γ`
(`0 ≤ γ < 1`) has geometric error decay and at most one fixed point. Iteration
is defined locally (the zero-mathlib core carries no `Function.iterate` lemmas
under the current imports). -/

/-- `n`-fold iteration of `F`. -/
def iterate {α : Type} (F : α → α) : Nat → α → α
  | 0, x => x
  | n + 1, x => F (iterate F n x)

/-- The iteration successor equation, by definition. -/
theorem iterate_succ {α : Type} (F : α → α) (n : Nat) (x : α) :
    iterate F (n + 1) x = F (iterate F n x) := rfl

/-- A Banach contraction certificate: a factor in `[0, 1)`. -/
structure BanachCertificate where
  /-- The contraction factor `γ = sup_t ‖I − λ_t L‖`. -/
  gamma : Rat
  /-- Nonnegativity. -/
  nonneg : 0 ≤ gamma
  /-- Strict contraction. -/
  lt_one : gamma < 1

/-- An `α`-metric contraction: `dist (F x) (F y) ≤ γ · dist x y`. -/
def IsContraction {α : Type} (dist : α → α → Rat) (gamma : Rat) (F : α → α) : Prop :=
  0 ≤ gamma ∧ ∀ x y, dist (F x) (F y) ≤ gamma * dist x y

/-- **Geometric convergence theorem (Theorem 5.2).** Under a contraction with
factor `γ`, the distance between `n`-fold iterates decays geometrically:
`dist (F⁽ⁿ⁾ x) (F⁽ⁿ⁾ y) ≤ γⁿ · dist x y`. -/
theorem banach_geometric_convergence {α : Type} (dist : α → α → Rat)
    (gamma : Rat) (F : α → α) (h : IsContraction dist gamma F) (x y : α) :
    ∀ n : Nat, dist (iterate F n x) (iterate F n y) ≤ gamma ^ n * dist x y := by
  have hq0 : 0 ≤ gamma := h.1
  have hstep : ∀ n : Nat,
      dist (iterate F (n + 1) x) (iterate F (n + 1) y) ≤
        gamma * dist (iterate F n x) (iterate F n y) := by
    intro n
    rw [iterate_succ F n x, iterate_succ F n y]
    exact h.2 _ _
  exact P2CCore.geometric_contraction_bound
    (fun n => dist (iterate F n x) (iterate F n y)) gamma hq0 hstep

/-- The geometric majorant is non-increasing for `0 ≤ γ ≤ 1`, for a nonnegative
metric. -/
theorem banach_geometric_nonincreasing {α : Type} (dist : α → α → Rat)
    (F : α → α) (c : BanachCertificate) (_h : IsContraction dist c.gamma F)
    (hnonneg : ∀ x y : α, 0 ≤ dist x y) (x y : α) :
    ∀ n : Nat, c.gamma ^ (n + 1) * dist x y ≤ c.gamma ^ n * dist x y := by
  intro n
  have hle : c.gamma ^ (n + 1) ≤ c.gamma ^ n :=
    P2CCore.contraction_factor_nonincreasing c.gamma c.nonneg (Rat.le_of_lt c.lt_one) n
  exact Rat.mul_le_mul_of_nonneg_right hle (hnonneg x y)

/-- **Banach fixed-point uniqueness (Theorem 5.2).** Any two fixed points of a
strict contraction coincide. -/
theorem contraction_fixed_point_unique {α : Type} (dist : α → α → Rat)
    (gamma : Rat) (F : α → α)
    (_hγ0 : 0 ≤ gamma) (hγ1 : gamma < 1)
    (hlip : ∀ x y : α, dist (F x) (F y) ≤ gamma * dist x y)
    (hnonneg : ∀ x y : α, 0 ≤ dist x y)
    (hzero : ∀ x y : α, dist x y = 0 → x = y)
    {x y : α} (hx : F x = x) (hy : F y = y) : x = y := by
  have hd : dist x y ≤ gamma * dist x y := by
    have heq : dist x y = dist (F x) (F y) := by rw [hx, hy]
    calc dist x y = dist (F x) (F y) := heq
      _ ≤ gamma * dist x y := hlip x y
  have hd0 : dist x y = 0 := by
    by_cases hpos : 0 < dist x y
    · exfalso
      have hlt : gamma * dist x y < 1 * dist x y :=
        Rat.mul_lt_mul_of_pos_right hγ1 hpos
      rw [Rat.one_mul] at hlt
      exact Rat.lt_irrefl (P2CCore.rat_lt_of_le_of_lt hd hlt)
    · exact Rat.le_antisymm ((Rat.not_lt).mp hpos) (hnonneg x y)
  exact hzero x y hd0

end Multiplicity
