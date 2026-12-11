import Init

-- Test 1: native_decide on equality with free var
theorem eq_test (A : Fin 2 → Fin 2 → Rat) : A 0 0 = A 0 0 := by
  native_decide

-- Test 2: native_decide on inequality with free var
theorem le_test (A : Fin 2 → Fin 2 → Rat) : (A 0 0).abs ≤ (A 0 0).abs := by
  native_decide

-- Test 3: native_decide on 0 ≤ abs
theorem nonneg_test (A : Fin 2 → Fin 2 → Rat) : 0 ≤ (A 0 0).abs := by
  native_decide

-- Test 4: decide instead
theorem nonneg_test2 (A : Fin 2 → Fin 2 → Rat) : 0 ≤ (A 0 0).abs := by
  decide

-- Test 5: native_decide on concrete equality
theorem concrete_test : (1 : Rat) + (2 : Rat) = 3 := by
  native_decide