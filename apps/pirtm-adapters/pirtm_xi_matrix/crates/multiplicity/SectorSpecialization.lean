import Multiplicity.CoreOperator
import Multiplicity.NormBounds

/-!
# Multiplicity·SectorSpecialization — Lawful sector specializations (ADR-0172 M5)

Formalizes the sector-specialization layer of the Multiplicity corpus
(`docs/adr/Multiplicity_Open_Core_and_the_Core_Multiplicity_Operator.pdf`, §3.5, Theorem 5.2):

* a **lawful sector restriction** `R_s` is compression to a sector-invariant subbundle of the
  truncated finite prime-graded bundle;
* the **specialized operator** `Ω_s = R_s(Ω)` acts on a `P_CSL`-invariant subspace (i);
* **norm non-expansion**: every certified operator-norm bound for `Ω` also bounds `Ω_s`, i.e.
  `‖Ω_s‖ ≤ ‖Ω‖` (ii);
* **functoriality**: `R_{s'} ∘ R_s = R_{s' ∧ s}`, the meet being the pointwise `{0,1}`-mask
  product (iii).

## Finite model

A sector is a `{0,1}`-valued **prime mask** `ρ : Fin N → Int` (`LawfulMask`); the restriction is
the compression `restrict P X = P ∘ X ∘ P` by the prime-diagonal projector `P = primeScalar ρ`.
This preserves exactly the three facts Theorem 5.2 relies on: compression to a coordinate
subbundle (i), norm non-expansion from the `{0,1}` mask (ii), and commuting-projector meets (iii).
The fibre sup-norm `supNorm` and the mask arithmetic are defined explicitly (the zero-mathlib
core carries no `Finset`/`Int.abs`).

Governing artifacts:
* `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M5)
* `lean/Multiplicity/CoreOperator.lean` (M3), `lean/Multiplicity/NormBounds.lean` (M4)
-/

namespace Multiplicity

/-! ## Section: lawful {0,1} prime masks -/

/-- A prime mask: a per-fibre scalar. A lawful projection mask takes only values `0` and `1`. -/
abbrev Mask (N : Nat) := Fin N → Int

/-- A lawful (`{0,1}`-valued) prime mask, i.e. an orthogonal prime-fibre projection. -/
def LawfulMask {N : Nat} (ρ : Mask N) : Prop := ∀ i, ρ i = 0 ∨ ρ i = 1

/-- Pointwise (`∧`) product of masks; on `{0,1}` masks this is the meet. -/
def mulMask {N : Nat} (ρ σ : Mask N) : Mask N := fun i => ρ i * σ i

theorem mulMask_comm {N : Nat} (ρ σ : Mask N) : mulMask ρ σ = mulMask σ ρ := by
  funext i; simp only [mulMask]; rw [Int.mul_comm]

theorem mulMask_assoc {N : Nat} (ρ σ τ : Mask N) :
    mulMask (mulMask ρ σ) τ = mulMask ρ (mulMask σ τ) := by
  funext i; simp only [mulMask]; rw [Int.mul_assoc]

theorem mulMask_lawful {N : Nat} {ρ σ : Mask N} (hρ : LawfulMask ρ) (hσ : LawfulMask σ) :
    LawfulMask (mulMask ρ σ) := by
  intro i
  rcases hρ i with h | h <;> rcases hσ i with h' | h' <;>
    rw [mulMask, h, h'] <;> decide

/-! ## Section: mask composition of prime-diagonal blocks -/

/-- Composing `primeScalar`s multiplies the masks. -/
theorem primeScalar_comp {N d : Nat} (ρ σ : Mask N) :
    primeScalar (N:=N) (d:=d) ρ ∘ primeScalar σ = primeScalar (mulMask ρ σ) := by
  funext v i j
  simp only [Function.comp_apply, primeScalar, mulMask, mulPoint]
  rw [Int.mul_assoc]

/-- The pointwise form of `primeScalar_comp`. -/
theorem primeScalar_comp_apply {N d : Nat} (ρ σ : Mask N) (w : State N d) :
    primeScalar (N:=N) (d:=d) ρ (primeScalar σ w) = primeScalar (mulMask ρ σ) w :=
  congrFun (primeScalar_comp ρ σ) w

/-! ## Section: fibre sup-norm and its non-expansion under a lawful mask -/

/-- Maximum of a list of integers (`0` on the empty list). -/
def maxList : List Int → Int
  | [] => 0
  | x :: xs => max x (maxList xs)

theorem le_maxList {b : Int} : ∀ {xs : List Int}, b ∈ xs → b ≤ maxList xs
  | [], h => by simp at h
  | _ :: xs, h => by
      rw [List.mem_cons] at h
      rcases h with rfl | h
      · exact Int.le_max_left _ _
      · exact Int.le_trans (le_maxList h) (Int.le_max_right _ _)

theorem maxList_le {b : Int} (hb : 0 ≤ b) :
    ∀ {xs : List Int}, (∀ x, x ∈ xs → x ≤ b) → maxList xs ≤ b
  | [], _ => hb
  | x :: _xs, h =>
      (Int.max_le).mpr
        ⟨h x (List.mem_cons_self), maxList_le hb (fun y hy => h y (List.mem_cons_of_mem x hy))⟩

theorem maxList_map_le {α : Type} {f g : α → Int} :
    ∀ {xs : List α}, (∀ x, x ∈ xs → f x ≤ g x) → maxList (xs.map f) ≤ maxList (xs.map g)
  | [], _ => Int.le_refl 0
  | x :: _xs, h =>
      (Int.max_le).mpr
        ⟨Int.le_trans (h x (List.mem_cons_self)) (Int.le_max_left _ _),
         Int.le_trans (maxList_map_le (fun y hy => h y (List.mem_cons_of_mem x hy)))
           (Int.le_max_right _ _)⟩

/-- The fibre sup-norm `max_{i,j} |v i j|` of a bundle state. -/
def supNorm {N d : Nat} (v : State N d) : Int :=
  maxList ((List.finRange N).map (fun i =>
    maxList ((List.finRange d).map (fun j => absI (v i j)))))

/-- A certified operator-norm bound: `b` dominates `X` in the induced sup-norm,
`supNorm (X v) ≤ b · supNorm v`. -/
def IsOpBound {N d : Nat} (X : End N d) (b : Int) : Prop :=
  ∀ v, supNorm (X v) ≤ b * supNorm v

/-- A `{0,1}` mask does not increase the absolute value of a product. -/
theorem absI_mul_mask {a x : Int} (h : a = 0 ∨ a = 1) : absI (a * x) ≤ absI x := by
  rcases h with rfl | rfl
  · rw [Int.zero_mul, absI_zero]; exact absI_nonneg x
  · rw [Int.one_mul]; exact Int.le_refl _

/-- **State non-expansion.** A lawful mask's prime-diagonal projection does not increase the
fibre sup-norm: `supNorm (P_ρ v) ≤ supNorm v`. -/
theorem primeScalar_supNorm_le {N d : Nat} {ρ : Mask N} (hρ : LawfulMask ρ) (v : State N d) :
    supNorm (primeScalar (N:=N) (d:=d) ρ v) ≤ supNorm v := by
  unfold supNorm
  refine maxList_map_le (f := fun i =>
      maxList ((List.finRange d).map (fun j => absI (primeScalar (N:=N) (d:=d) ρ v i j))))
    (g := fun i => maxList ((List.finRange d).map (fun j => absI (v i j)))) ?_
  intro i _
  refine maxList_map_le (f := fun j => absI (primeScalar (N:=N) (d:=d) ρ v i j))
    (g := fun j => absI (v i j)) ?_
  intro j _
  dsimp only [primeScalar, mulPoint]
  exact absI_mul_mask (hρ i)

/-! ## Section: sector restriction, invariance, non-expansion, functoriality -/

/-- Compression of an operator `X` to the sector subbundle: `R_P(X) = P ∘ X ∘ P`. -/
def restrict {N d : Nat} (P X : End N d) : End N d := P ∘ X ∘ P

/-- **Theorem 5.2(ii) — norm non-expansion.** Compression to a sector-invariant subbundle cannot
increase any certified operator-norm bound: if `b` bounds `Ω`, then `b` bounds `Ω_s = R_s(Ω)`. -/
theorem restrict_norm_nonexpansion {N d : Nat} {ρ : Mask N} (hρ : LawfulMask ρ)
    (X : End N d) (b : Int) (hb : 0 ≤ b) (hX : IsOpBound X b) :
    IsOpBound (restrict (primeScalar (N:=N) (d:=d) ρ) X) b := by
  intro v
  unfold restrict
  simp only [Function.comp_apply]
  calc supNorm (primeScalar ρ (X (primeScalar ρ v)))
      ≤ supNorm (X (primeScalar ρ v)) := primeScalar_supNorm_le hρ _
    _ ≤ b * supNorm (primeScalar ρ v) := hX _
    _ ≤ b * supNorm v := Int.mul_le_mul_of_nonneg_left (primeScalar_supNorm_le hρ v) hb

/-- **Theorem 5.2(iii) — functoriality.** Nested sector restrictions compose through the meet:
`R_{s'} ∘ R_s = R_{s' ∧ s}`. -/
theorem restrict_restrict {N d : Nat} (ρ' ρ : Mask N) (X : End N d) :
    restrict (primeScalar (N:=N) (d:=d) ρ') (restrict (primeScalar ρ) X) =
      restrict (primeScalar (mulMask ρ' ρ)) X := by
  funext v
  unfold restrict
  simp only [Function.comp_apply]
  rw [primeScalar_comp_apply ρ ρ' v, mulMask_comm ρ ρ',
      primeScalar_comp_apply ρ' ρ (X (primeScalar (mulMask ρ' ρ) v))]

/-- The specialized operator `Ω_s = R_s(Ω)`. -/
def sectorOp {N d : Nat} (ρ : Mask N) (sigma kappa xi : Mask N) (G : FibreLinear d) : End N d :=
  restrict (primeScalar ρ) (Omega sigma kappa xi G)

/-- Commutation is preserved by compression past a commuting projector. -/
theorem commutes_restrict {N d : Nat} {P A Q : End N d}
    (hPQ : ∀ v, P (Q v) = Q (P v)) (hAQ : commutes A Q) :
    commutes (restrict P A) Q := by
  intro v
  unfold restrict
  simp only [Function.comp_apply]
  calc P (A (P (Q v))) = P (A (Q (P v))) := by rw [hPQ v]
    _ = P (Q (A (P v))) := by rw [hAQ (P v)]
    _ = Q (P (A (P v))) := hPQ (A (P v))

/-- A prime mask commutes with the lawfulness projector `P_CSL`. -/
theorem commutes_mask_PCSL {N d : Nat} (ρ support xi : Mask N) :
    commutes (primeScalar (N:=N) (d:=d) ρ) (PCSL support xi) :=
  commutes_meet (commutes_of_comp (primeScalar_comm ρ support))
    (commutes_of_comp (primeScalar_comm ρ (fixed N xi)))

/-- **Theorem 5.2(i) — invariance.** The specialized operator `Ω_s = R_s(Ω)` acts on a
`P_CSL`-invariant subspace: `[Ω_s, P_CSL] = 0`. -/
theorem sectorOp_commutes_PCSL {N d : Nat} (ρ support xi sigma kappa : Mask N)
    (G : FibreLinear d) :
    commutes (sectorOp ρ sigma kappa xi G) (PCSL support xi) :=
  commutes_restrict (commutes_mask_PCSL ρ support xi)
    (commutes_Omega_PCSL sigma kappa xi support G)

/-- **Theorem 5.2(ii) for `Ω_s`.** Every certified bound for `Ω` bounds `Ω_s`. -/
theorem sectorOp_norm_nonexpansion {N d : Nat} {ρ : Mask N} (hρ : LawfulMask ρ)
    (sigma kappa xi : Mask N) (G : FibreLinear d) (b : Int) (hb : 0 ≤ b)
    (hΩ : IsOpBound (Omega sigma kappa xi G) b) :
    IsOpBound (sectorOp ρ sigma kappa xi G) b :=
  restrict_norm_nonexpansion hρ (Omega sigma kappa xi G) b hb hΩ

/-- **Theorem 5.2(iii) for `Ω_s`.** Nested sector specializations meet: `R_{s'} ∘ R_s = R_{s' ∧ s}`. -/
theorem sectorOp_compose {N d : Nat} (ρ' ρ : Mask N) (sigma kappa xi : Mask N)
    (G : FibreLinear d) :
    restrict (primeScalar (N:=N) (d:=d) ρ') (sectorOp ρ sigma kappa xi G) =
      sectorOp (mulMask ρ' ρ) sigma kappa xi G :=
  restrict_restrict ρ' ρ (Omega sigma kappa xi G)

end Multiplicity