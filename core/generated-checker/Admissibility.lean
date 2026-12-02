-- Generated checker for admissibility core (Phase B)
-- Compiled through PrismPM from core/admissibility.lex.tex

namespace Admissibility

structure Matrix (m n : ℕ) where
  entries : List (List ℚ)

def spectralNorm1 {m n : ℕ} (G : Matrix m n) : ℚ :=
  (List.range n).map fun j =>
    (List.range m).map fun i =>
      abs (G.entries[i][j])
    |>.foldl (fun acc x => acc + x) 0
  |>.maximum (by exact ⟨0, by simp_all [Matrix] <;> norm_num⟩)

def contractive {m n : ℕ} (g : Matrix m n) : Bool :=
  spectralNorm1 g < 1

theorem contractivity_bound {m n : ℕ} (g : Matrix m n) :
  contractive g = true := by
  sorry

end Admissibility
