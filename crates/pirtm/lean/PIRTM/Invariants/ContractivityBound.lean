namespace PIRTM.Invariants

def MATRIX_SCALE : Nat := 16

structure Matrix3 where
  scaledEntries : Fin 3 → Fin 3 → Nat

def columnSum (G : Matrix3) (j : Fin 3) : Nat :=
  G.scaledEntries 0 j + G.scaledEntries 1 j + G.scaledEntries 2 j

def spectralNorm1 (G : Matrix3) : Nat :=
  max (columnSum G 0) (max (columnSum G 1) (columnSum G 2))

def pirtmTransitionMatrix : Matrix3 where
  scaledEntries i j :=
    if i.val = j.val then 4
    else if i.val + 1 = j.val ∨ j.val + 1 = i.val then 2
    else 1

theorem pirtm_contractivity_bound :
    spectralNorm1 pirtmTransitionMatrix < MATRIX_SCALE := by
  decide

theorem pirtm_general_contractivity (G : Matrix3)
    (hcolumns : ∀ j : Fin 3, columnSum G j < MATRIX_SCALE) :
    spectralNorm1 G < MATRIX_SCALE := by
  simp only [spectralNorm1, Nat.max_lt]
  exact ⟨hcolumns 0, ⟨hcolumns 1, hcolumns 2⟩⟩

end PIRTM.Invariants
