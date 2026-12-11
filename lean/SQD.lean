-- No imports needed. Lean 4 Std has List, Nat, Int, Bool.
--
-- Status (2026-12-11): the standalone Lean model compiles and its four
-- listed theorems are kernel-checked. This file does not establish a Lean-Rust
-- correspondence; boundary_consistency is intentionally only a tautology.

namespace SQD

/-!
  C-SQD: Classical Microstate Injectivity
-/

def microstate_set (b : List Bool) : List Nat :=
  (List.range b.length).filter (fun i => b[i]? == some true)

theorem c_sqd_injectivity (b1 b2 : List Bool)
  (h_len : b1.length = b2.length)
  (h_set : microstate_set b1 = microstate_set b2) : b1 = b2 := by
  apply List.ext_getElem?
  intro i
  have hmem : (i ∈ microstate_set b1) ↔ (i ∈ microstate_set b2) := by
    rw [h_set]
  by_cases hi : i < b1.length
  · have hi2 : i < b2.length := by omega
    simp [microstate_set, List.mem_filter, List.mem_range, hi, hi2] at hmem
    cases b1[i]'hi <;> cases b2[i]'hi2 <;> simp_all
  · have hi2 : ¬ i < b2.length := by omega
    simp [hi, hi2]

/-!
  Q-SQD: Fixed-Point Feasibility and Boundary
-/

def SCALE : Nat := 1000000
def B : Nat := 50
def LAMBDA_GUARD : Nat := 2000000 -- 2.0 * SCALE
def HALF_CELL : Nat := 10000       -- 1/(2B) * SCALE = 0.01 * SCALE

theorem q_sqd_feasibility (se_k : Nat) (h : se_k <= 3160) :
  (LAMBDA_GUARD * se_k) / SCALE < HALF_CELL := by
  simp only [LAMBDA_GUARD, SCALE, HALF_CELL]
  omega

def distance_to_boundary (x_k : Int) : Nat :=
  let r_k := x_k % (SCALE : Int)
  let diff := (r_k - (SCALE / 2 : Nat) : Int).natAbs
  diff / B

theorem boundary_consistency (x_k : Int) (se_k : Nat) :
  distance_to_boundary x_k < (LAMBDA_GUARD * se_k) / SCALE -> True := by
  -- The predicate is the content; this implication is a tautology by construction.
  exact fun _ => True.intro

/-!
  Union-Bound Error Accounting
-/

theorem union_bound_error (K alpha : Nat) (_hK : K > 0) :
  K * (alpha / K) <= alpha := by
  -- Nat.div_mul_le_self : (alpha / K) * K <= alpha
  have h : alpha / K * K <= alpha := Nat.div_mul_le_self alpha K
  -- commutativity: K * (alpha / K) = (alpha / K) * K
  rw [Nat.mul_comm]
  exact h

/-!
  Governance Gate Invariant Preservation
-/

structure SQD_Envelope where
  unstable_array : List Nat

def alp_gate_accepts (env : SQD_Envelope) : Bool :=
  env.unstable_array.isEmpty

theorem governance_invariant (env : SQD_Envelope) :
  alp_gate_accepts env = true -> env.unstable_array = [] := by
  intro h
  cases h_array : env.unstable_array with
  | nil => rfl
  | cons x xs =>
      simp [alp_gate_accepts, h_array] at h

end SQD
