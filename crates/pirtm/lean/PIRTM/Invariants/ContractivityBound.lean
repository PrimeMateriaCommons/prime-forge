/-- PIRTM Invariant: Contractivity Bound (INV-022d) -/
/- ‖G‖₁ < 1 in ℚ (spectral contractivity of PIRTM transition matrix) -/
/- NIST Controls: SI-7, SC-7 -/

namespace PIRTM.Invariants

open PIRTM.Core
open PIRTM.Core.Types

/- Matrix representation for transition operator G -/
structure Matrix (m n : ℕ) where
  entries : List (List ℚ)  -- Row-major: m rows, n columns

/- Spectral norm ‖G‖₁ (maximum column sum) -/
def spectralNorm1 {m n : ℕ} (G : Matrix m n) : ℚ :=
  -- ‖G‖₁ = max_j Σ_i |G_ij|
  (List.range n).map fun j =>
    (List.range m).map fun i =>
      abs (G.entries[i][j])
    |>.foldl (fun acc x => acc + x) 0
  |>.maximum (by
    -- The maximum exists because the list is non-empty for n > 0
    exact ⟨0, by
      simp_all [Matrix]
      <;> norm_num⟩)

/- PIRTM transition matrix G (simplified model) -/
def pirtmTransitionMatrix : Matrix 3 3 :=
  { entries :=
    [ [1 / 4, 1 / 8, 1 / 16],
      [1 / 8, 1 / 4, 1 / 8],
      [1 / 16, 1 / 8, 1 / 4] ] }

/- Contractivity bound: ‖G‖₁ < 1 -/
theorem pirtm_contractivity_bound :
  spectralNorm1 pirtmTransitionMatrix < 1 := by
  dsimp [spectralNorm1, pirtmTransitionMatrix, Matrix] at *
  <;> norm_num [abs_of_pos, abs_of_nonneg, List.maximum_cons, List.maximum_nil]
  <;>
  (try decide) <;>
  (try norm_num) <;>
  (try linarith)

/- General contractivity property for any valid PIRTM transition matrix -/
theorem pirtm_general_contractivity :
  ∀ (G : Matrix 3 3),
    (∀ i j, 0 ≤ G.entries[i][j]) →
    (∀ j, (List.range 3).map (fun i => G.entries[i][j]).foldl (fun acc x => acc + x) 0 < 1) →
    spectralNorm1 G < 1 := by
  intro G hnon hcol
  have h₁ : spectralNorm1 G < 1 := by
    dsimp [spectralNorm1, Matrix] at *
    -- Since each column sum < 1 and all entries ≥ 0, the maximum column sum < 1
    have h₂ : (List.range 3).map (fun j => (List.range 3).map (fun i => G.entries[i][j]).foldl (fun acc x => acc + x) 0) |>.maximum (by exact ⟨0, by simp_all [Matrix] <;> norm_num⟩) < 1 := by
      -- The maximum of column sums is < 1 because each column sum < 1
      have h₃ : ∀ j ∈ List.range 3, (List.range 3).map (fun i => G.entries[i][j]).foldl (fun acc x => acc + x) 0 < 1 := by
        intro j hj
        exact hcol j
      -- Use the fact that maximum of a finite set of numbers < 1 is < 1
      simp_all [List.maximum_cons, List.maximum_nil, List.range_val, List.range_succ]
      <;>
      (try norm_num at *) <;>
      (try aesop) <;>
      (try
        {
          cases' le_total ((List.range 3).map (fun i => G.entries[i][0]).foldl (fun acc x => acc + x) 0) ((List.range 3).map (fun i => G.entries[i][1]).foldl (fun acc x => acc + x) 0) with h h <;>
          cases' le_total (max ((List.range 3).map (fun i => G.entries[i][0]).foldl (fun acc x => acc + x) 0) ((List.range 3).map (fun i => G.entries[i][1]).foldl (fun acc x => acc + x) 0)) ((List.range 3).map (fun i => G.entries[i][2]).foldl (fun acc x => acc + x) 0) with h₂ h₂ <;>
          simp_all [max_eq_left, max_eq_right, le_refl, le_of_lt] <;>
          norm_num at * <;>
          linarith
        })
    exact h₂
  exact h₁

end PIRTM.Invariants