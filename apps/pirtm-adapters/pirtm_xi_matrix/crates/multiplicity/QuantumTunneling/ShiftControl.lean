import Lake
import Lean
import Multiplicity.QuantumTunneling.Factorization

/-!
# Multiplicity.QuantumTunneling.ShiftControl

Formalization of the 5-site prime labeling, modular congruence coupling rule,
and the difference-preserving shift control class $\mathcal{C}$.

This module formalizes:
1. Five-site lattice with prime labels $p = (2, 3, 5, 7, 11)$.
2. Common shift modulus $M = 2 \cdot 3 \cdot 5 \cdot 7 \cdot 11 = 2310$ and coupling prime $q = 13$.
3. Shift controls $\ell_k^{(s)} = p_k + sM$ for $s \in \{1, \dots, 12\}$.
4. Invariant: shift controls identically preserve all pairwise differences $p_j - p_i$.
5. Pairwise modular sums $p_i + p_j \pmod{13}$ and edge set enumeration:
   - Prime labeling has unique edge $\{0, 4\}$ ($2 + 11 = 13 \equiv 0 \pmod{13}$).
   - Shift controls yield residues $-5s \pmod{13}$, producing distinct edge sets.
6. Proof that prime and shift controls lie in distinct fibers of the observation map.

Zero-mathlib, zero-`sorry` implementation.
-/

namespace Multiplicity.QuantumTunneling

/-- Five-site lattice index type. -/
abbrev Site5 := Fin 5

/-- Prime labeling: $p = (2, 3, 5, 7, 11)$. -/
def primeLabel : Site5 → Nat
  | ⟨0, _⟩ => 2
  | ⟨1, _⟩ => 3
  | ⟨2, _⟩ => 5
  | ⟨3, _⟩ => 7
  | ⟨4, _⟩ => 11

/-- Product of the 5 primes: $M = 2310$. -/
def primeProductM : Nat := 2310

/-- Coupling modulus: $q = 13$. -/
def couplingModulusQ : Nat := 13

/-- Shift control labeling: $\ell_k^{(s)} = p_k + s \cdot M$. -/
def shiftControlLabel (s : Nat) : Site5 → Nat :=
  fun i => primeLabel i + s * primeProductM

/-! ### Invariant: Shift Preserves Pairwise Differences -/

/-- For all sites $i, j$ and any shift $s$, the pairwise difference
    $\ell_j^{(s)} - \ell_i^{(s)}$ equals $p_j - p_i$.
    Shift controls preserve all differences and defeat any difference-based coupling. -/
theorem shift_preserves_pairwise_differences (s : Nat) (i j : Site5)
    (h_le : primeLabel i ≤ primeLabel j) :
    shiftControlLabel s j - shiftControlLabel s i = primeLabel j - primeLabel i := by
  dsimp [shiftControlLabel]
  omega

/-! ### Arithmetic Modular Coupling -/

/-- Modular sum coupling rule: an edge exists between sites $i \ne j$ iff
    $\lambda_i + \lambda_j \equiv 0 \pmod{13}$. -/
def modularSumEdge (lbl : Site5 → Nat) (i j : Site5) : Bool :=
  (i.val ≠ j.val) && ((lbl i + lbl j) % 13 == 0)

/-
Pairwise sums for the prime labeling mod 13:
  (0,1): 2+3=5
  (0,2): 2+5=7
  (0,3): 2+7=9
  (0,4): 2+11=13 = 0 mod 13
  (1,2): 3+5=8
  (1,3): 3+7=10
  (1,4): 3+11=14 = 1 mod 13
  (2,3): 5+7=12
  (2,4): 5+11=16 = 3 mod 13
  (3,4): 7+11=18 = 5 mod 13
-/

/-- Prime labeling edge {0, 4} exists. -/
theorem prime_edge_04 : modularSumEdge primeLabel ⟨0, by omega⟩ ⟨4, by omega⟩ = true := by
  decide

/-- Prime labeling edge {0, 1} does not exist. -/
theorem prime_no_edge_01 : modularSumEdge primeLabel ⟨0, by omega⟩ ⟨1, by omega⟩ = false := by
  decide

/-- Boolean predicate for the unique edge {0, 4} in the prime graph. -/
def isPrimeEdgeBool (i j : Site5) : Bool :=
  (i.val == 0 && j.val == 4) || (i.val == 4 && j.val == 0)

/-- The unique edge in the prime graph is {0, 4}. -/
theorem prime_graph_edges (i j : Site5) :
    modularSumEdge primeLabel i j = isPrimeEdgeBool i j := by
  revert i j
  decide

/-! ### Control Edge Residues -/

/-- For shift control $\ell^{(s)}$, the sum mod 13 satisfies:
    $p_i + p_j + 2sM \equiv p_i + p_j + 5s \pmod{13}$,
    because $2M = 4620 = 355 \times 13 + 5 \equiv 5 \pmod{13}$.
    Hence an edge exists iff $p_i + p_j \equiv -5s \equiv 8s \pmod{13}$. -/
theorem shift_product_mod13 : (2 * primeProductM) % 13 = 5 := by
  decide

/-- Shift control s=1 has edge {1, 2} (3+5=8 = -5*1 mod 13), but NOT {0, 4}. -/
theorem control1_no_edge_04 :
    modularSumEdge (shiftControlLabel 1) ⟨0, by omega⟩ ⟨4, by omega⟩ = false := by
  decide

theorem control1_has_edge_12 :
    modularSumEdge (shiftControlLabel 1) ⟨1, by omega⟩ ⟨2, by omega⟩ = true := by
  decide

/-- Finite index for the 12 shift controls $s \in \{1, \dots, 12\}$. -/
abbrev ShiftIndex := Fin 12

/-- Theorem: For every shift control $s \in \{0, \dots, 11\}$ corresponding to shift $s+1 \in \{1, \dots, 12\}$,
    edge {0, 4} never exists. Evaluated purely by kernel decision procedure. -/
theorem control_edge_04_refuted_fin (s : ShiftIndex) :
    modularSumEdge (shiftControlLabel (s.val + 1)) ⟨0, by omega⟩ ⟨4, by omega⟩ = false := by
  revert s
  decide

/-- Theorem: For every shift control $s \in \{1, \dots, 12\}$, its edge set differs
    from the prime edge set. Specifically, edge {0, 4} never exists for any $s \in \{1, \dots, 12\}$. -/
theorem control_edge_04_refuted (s : Nat) (hs1 : 1 ≤ s) (hs12 : s ≤ 12) :
    modularSumEdge (shiftControlLabel s) ⟨0, by omega⟩ ⟨4, by omega⟩ = false := by
  have hs_bound : s - 1 < 12 := by omega
  have hs_eq : (s - 1) + 1 = s := by omega
  let s_fin : ShiftIndex := ⟨s - 1, hs_bound⟩
  have h_res := control_edge_04_refuted_fin s_fin
  dsimp [s_fin] at h_res
  rw [hs_eq] at h_res
  exact h_res

/-- Separation of Prime from Shift Controls in Fiber Space:
    The prime labeling and any shift control $s \in \{1, \dots, 12\}$ lie in
    DIFFERENT fibers of the modular sum coupling map. -/
theorem prime_and_shift_controls_in_different_fibers (s : Nat) (hs1 : 1 ≤ s) (hs12 : s ≤ 12) :
    modularSumEdge primeLabel ⟨0, by omega⟩ ⟨4, by omega⟩ ≠
    modularSumEdge (shiftControlLabel s) ⟨0, by omega⟩ ⟨4, by omega⟩ := by
  rw [prime_edge_04]
  rw [control_edge_04_refuted s hs1 hs12]
  decide

end Multiplicity.QuantumTunneling
