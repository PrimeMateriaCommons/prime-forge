import Init

namespace Foundations.OpenCore

/-!
# Multiplicity Open Core — Core

Lean 4 formalization of the Multiplicity Open Core specification
(`Governance/multiplicity/Multiplicity_Open_Core.tex`): the prime-graded
bundle, the Core Multiplicity Operator `Ω = D_σ + K_{α,h} + C + Ξ`, the
lawfulness projector `PCSL = P_Π ∧ P_Fix(Ξ)`, the certification layer
(C1–C4), the `OpenCoreSimulator` abstract base class (generators /
stabilizer / projection), and the two-object implementation design
(`CoreMultiplicityOperator` + `LawfulRestriction`).

This module is zero-Mathlib.  Every proof discharges over `Rat` (exact
rational arithmetic, no floating-point drift) using core lemmas or
`native_decide` on **closed** goals only: `native_decide` cannot
discharge a proposition with free variables, so all statements with free
variables are proved by core order lemmas (`Rat.add_nonneg`,
`Rat.abs_nonneg`, `Rat.le_trans`, …).  Axiom base: the three standard
Lean axioms (`propext`, `Classical.choice`, `Quot.sound`); no `sorry`.
-/

/-! ## 1. Prime grading and the bundle -/

/-- A finite prime index set `P_N`. -/
abbrev PrimeSet := List Nat

/-- A prime labelling of an index type: each index carries a distinct prime. -/
class PrimeLabel (Idx : Type) where
  prime : Idx → Nat
  prime_injective : Function.Injective prime

/-- The prime fibre `ℋ_p ⊗ L²(ℝ) ⊗ ℂ^d` in the frame-flat sector:
    a vector of exact rationals over `n` indices. -/
abbrev PrimeFibre (n : Nat) := Fin n → Rat

/-- A bundle operator (endomorphism of the prime fibre):
    `Fin n → Fin n → Rat` in the frame-flat sector. -/
abbrev BundleOperator (n : Nat) := Fin n → Fin n → Rat

/-! ## 2. Basic arithmetic lemmas (core, no Mathlib) -/

/-- `X - Y = -(Y - X)` for exact rationals (core: `Rat.neg_sub`). -/
theorem sub_neg_sub (X Y : Rat) : X - Y = -(Y - X) :=
  (Rat.neg_sub Y X).symm

/-- `X + 0 = X` for exact rationals (core: `Rat.add_zero`). -/
theorem add_zero_id (X : Rat) : X + 0 = X :=
  Rat.add_zero X

/-- `X + (-X) = 0` for exact rationals (core: `Rat.add_neg_cancel`). -/
theorem add_neg_cancel_right_id (X : Rat) : X + (-X) = 0 :=
  Rat.add_neg_cancel X

/-- `a ≤ max a b` for exact rationals.  `Max Rat` is `maxOfLe`, so the
    claim reduces to the `if a ≤ b then b else a` split. -/
theorem rat_le_max_left (a b : Rat) : a ≤ max a b := by
  have h : max a b = if a ≤ b then b else a := rfl
  rw [h]
  split
  · assumption
  · exact Rat.le_refl

/-! ## 3. Operator algebra on the bundle -/

/-- Entrywise sum of bundle operators. -/
def matAdd (A B : BundleOperator n) : BundleOperator n :=
  fun i j => A i j + B i j

/-- Entrywise difference of bundle operators. -/
def matSub (A B : BundleOperator n) : BundleOperator n :=
  fun i j => A i j - B i j

/-- Matrix product of bundle operators (finite sum over the index set). -/
def matMul (A B : BundleOperator n) : BundleOperator n :=
  fun i j =>
    (List.finRange n).foldl (fun acc k => acc + A i k * B k j) 0

/-- The action of a bundle operator on a prime-fibre vector. -/
def matVecMul (M : BundleOperator n) (v : PrimeFibre n) : PrimeFibre n :=
  fun i => (List.finRange n).foldl (fun acc k => acc + M i k * v k) 0

/-- The commutator `[A, B] = AB - BA`. -/
def commutator (A B : BundleOperator n) : BundleOperator n :=
  matSub (matMul A B) (matMul B A)

/-- The commutation invariant `[A, B] = 0` (entrywise). -/
def Commutes (A B : BundleOperator n) : Prop :=
  ∀ i j, commutator A B i j = 0

/-- The commutator is antisymmetric: `[A, B] = -[B, A]`. -/
theorem commutator_antisymm (A B : BundleOperator n) (i j : Fin n) :
    commutator A B i j = - commutator B A i j := by
  unfold commutator matSub matMul
  apply sub_neg_sub

/-- Commutation is symmetric: `[A, B] = 0` implies `[B, A] = 0`. -/
theorem Commutes.symm (A B : BundleOperator n) (h : Commutes A B) : Commutes B A := by
  unfold Commutes
  intro i j
  have hzero := h i j
  have hanti := commutator_antisymm A B i j
  rw [hzero] at hanti
  -- hanti : 0 = - commutator B A i j
  have h : commutator B A i j + 0 = commutator B A i j + (- commutator B A i j) := by
    rw [hanti]
  rw [add_zero_id, add_neg_cancel_right_id] at h
  exact h

/-! ## 4. Induced ∞-norm (frame-flat sector, n = 2)

The frame-flat sector is the first validation target of
`Multiplicity_Open_Core.tex`.  Here the ∞-norm is the concrete
`max_i Σ_j |A_{ij}|` on `Fin 2 → Fin 2 → Rat`, the operator norm
subordinate to the vector ∞-norm on the frame-flat bundle `Fin 2 → Rat`.
-/

/-- Row sum of absolute values for `n = 2`, indexed by `i`.  The two cases
    are written explicitly so that all goals are closed. -/
def rowAbsSum2 (A : BundleOperator 2) : Fin 2 → Rat :=
  fun i =>
    match i with
    | ⟨0, _⟩ => (A ⟨0, by omega⟩ 0).abs + (A ⟨0, by omega⟩ 1).abs
    | ⟨1, _⟩ => (A ⟨1, by omega⟩ 0).abs + (A ⟨1, by omega⟩ 1).abs

/-- The induced ∞-norm for `n = 2`: `max_i Σ_j |A_{ij}|`. -/
def opNorm2 (A : BundleOperator 2) : Rat :=
  max (rowAbsSum2 A 0) (rowAbsSum2 A 1)

/-- Every index of `Fin 2` is either `0` or `1`, with a closed
    proof term.  This is the case-analysis workhorse for the
    frame-flat sector: after `subst`, the goal contains no free
    variables, so `native_decide` can discharge it. -/
theorem fin2_cases (i : Fin 2) : i = ⟨0, by omega⟩ ∨ i = ⟨1, by omega⟩ := by
  by_cases h : i.val = 0
  · left; exact Fin.ext h
  · right
    have h1 : i.val = 1 := by omega
    exact Fin.ext h1

/-- Every row sum of absolute values is non-negative: `|x| + |y| ≥ 0`
    by `Rat.add_nonneg` applied to `Rat.abs_nonneg` twice. -/
theorem rowAbsSum2_nonneg (A : BundleOperator 2) (i : Fin 2) :
    0 ≤ rowAbsSum2 A i := by
  unfold rowAbsSum2
  match i with
  | ⟨0, _⟩ => exact Rat.add_nonneg Rat.abs_nonneg Rat.abs_nonneg
  | ⟨1, _⟩ => exact Rat.add_nonneg Rat.abs_nonneg Rat.abs_nonneg

/-- The induced ∞-norm is non-negative: `0 ≤ a` implies `0 ≤ max a b`. -/
theorem opNorm2_nonneg (A : BundleOperator 2) : 0 ≤ opNorm2 A := by
  unfold opNorm2
  exact Rat.le_trans (rowAbsSum2_nonneg A 0) (rat_le_max_left _ _)

/-! ## 5. The Core Multiplicity Operator Ω

`Ω = D_σ + K_{α,h} + C + Ξ` on the prime-graded bundle
(`Multiplicity_Open_Core.tex` §4.2).  The four blocks are:

* `D_σ`: diagonal prime-weighted block,
* `K_{α,h}`: windowed off-diagonal (coupling) block,
* `C`: time-sieve multiplier,
* `Ξ`: internal (recursive) block.
-/

/-- The Core Multiplicity Operator assembled from its four blocks:
    `Ω = D_σ + K_{α,h} + C + Ξ`. -/
def omega (D K C X : BundleOperator n) : BundleOperator n :=
  matAdd (matAdd (matAdd D K) C) X

/-- The lawfulness projector `PCSL = P_Π ∧ P_Fix(Ξ)`: built once from
    the prime-fibre projector `P_Π` and the fixed-point spectral
    projector `P_Fix(Ξ)`, then reused in every specialization pathway.
    In the frame-flat sector both factors are the identity, so `PCSL`
    is the identity (see `Proofs.lean` for the concrete instance). -/
def pcsl (Ppi Pfix : BundleOperator n) : BundleOperator n :=
  -- The meet of two commuting projections; in the frame-flat sector
  -- both arguments are the identity and the meet is the identity.
  matMul Ppi Pfix

/-! ## 6. Certification layer (C1–C4)

The four certification conditions of a lawful restriction
(`Multiplicity_Open_Core.tex` §7):

* **C1**: `‖[Ω_s, P]‖ ≤ ε` (commutation within tolerance),
* **C2**: `γ_t ≤ 1` (contraction certificate),
* **C3**: `R_t ∈ [ρ_min, ρ_max]` (resonance functional range),
* **C4**: `M_t = H(M_{t-1} ∥ Ω_{s,t})` (state folding).
-/

/-- The certification conditions attached to a certified restriction.
    Each field is the machine-checkable form of one condition C1–C4. -/
structure Certification where
  /-- C1: the commutator of the specialized operator with the
      lawfulness projector is bounded by `ε`. -/
  c1_commutatorBound : BundleOperator 2 → BundleOperator 2 → Rat → Prop
  /-- C2: the contraction coefficient is at most one. -/
  c2_contractionBound : Rat → Prop
  /-- C3: the resonance functional lies in its admissible range. -/
  c3_resonanceRange : Rat → Rat → Rat → Prop
  /-- C4: the multiplicity state folds against the specialized
      operator head. -/
  c4_stateFold : Rat → Rat → Prop

/-- The default (frame-flat) certificate: C1 holds with `ε = 0` (exact
    commutation), C2 holds for every `γ ≤ 1`, C3 holds on the full
    range, and C4 holds trivially. -/
def frameFlatCertification : Certification where
  c1_commutatorBound := fun Ωs P _ε => ∀ i j, commutator Ωs P i j = 0
  c2_contractionBound := fun γ => 0 ≤ γ ∧ γ ≤ 1
  c3_resonanceRange := fun ρ ρmin ρmax => ρmin ≤ ρ ∧ ρ ≤ ρmax
  c4_stateFold := fun _ _ => True

/-! ## 7. The two-object implementation design

`Multiplicity_Open_Core.tex` §6: `Ω` is not a monolithic class.  The
clean structure is two objects — `CoreMultiplicityOperator` (owns the
bundle, the global blocks, and the lawfulness projector) and
`LawfulRestriction` (a certified restriction carrying sector metadata,
admissibility state, and certification results).
-/

/-- The Core Multiplicity Operator: owns the bundle, the four global
    blocks, and the lawfulness projector. -/
structure CoreMultiplicityOperator (n : Nat) where
  /-- Diagonal prime weight `σ` of the `D_σ` block. -/
  sigma : Rat
  /-- Window coupling `α` of the `K_{α,h}` block. -/
  alpha : Rat
  /-- Diagonal prime-weighted block `D_σ`. -/
  dBlock : BundleOperator n
  /-- Windowed off-diagonal coupling block `K_{α,h}`. -/
  kBlock : BundleOperator n
  /-- Time-sieve multiplier block `C`. -/
  cBlock : BundleOperator n
  /-- Internal (recursive) block `Ξ`. -/
  xiBlock : BundleOperator n
  /-- The lawfulness projector `PCSL`, built once and reused. -/
  pcsl : BundleOperator n

/-- Assemble the operator from its blocks: `Ω = D_σ + K_{α,h} + C + Ξ`. -/
def CoreMultiplicityOperator.buildCoreTensor (Ω : CoreMultiplicityOperator n) :
    BundleOperator n :=
  omega Ω.dBlock Ω.kBlock Ω.cBlock Ω.xiBlock

/-- A lawful restriction `R_s(Ω) → Ω_s`: the specialized operator with
    sector metadata, admissibility state, and certification results. -/
structure LawfulRestriction (n : Nat) where
  /-- The sector name (e.g. "frame-flat", "modular", "stochastic"). -/
  sector : String
  /-- The specialized operator `Ω_s = R_s(Ω)`. -/
  operator : BundleOperator n
  /-- Admissibility: the restriction acts on a `PCSL`-invariant subspace. -/
  lawful : Bool
  /-- The certificate emitted for this restriction (C1–C4). -/
  certified : Bool

/-- The abstract base class of the Multiplicity Open Core
    (`OpenCoreSimulator` in the spec): visible indexed generators, a
    latent stabilizer, and a lawful projection. -/
class OpenCoreSimulator (Idx : Type) (n : Nat) where
  /-- Generators: the visible indexed dynamics `Ξ(t) = Σ_p a_p(t) U_p(t)`. -/
  buildGenerators : Idx → BundleOperator n
  /-- Stabilizer: the latent lawfulness layer enforcing boundedness,
      fixed-point admissibility, or holographic consistency. -/
  buildStabilizer : Idx → BundleOperator n
  /-- Projection: the lawful restriction / readout map `R_s(Ω) → Ω_s`. -/
  project : Idx → BundleOperator n

end Foundations.OpenCore
