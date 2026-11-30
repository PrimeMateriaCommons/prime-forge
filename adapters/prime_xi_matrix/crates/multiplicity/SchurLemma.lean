import Multiplicity.QuiverRep

/-!
# Multiplicity.SchurLemma — Schur's Lemma and Orthogonal State Channel Isolation (ADR-0177 QR2)

Zero-mathlib, zero-sorry formalization of Schur's Lemma within the Multiplicity Theory framework:
- Group and monoid representations over discrete StateSpaces
- Intertwining operators (G-equivariant linear maps)
- Kernel and Range subspace invariance under group actions
- Irreducible representations and Schur's dichotomy (zero or isomorphism)
- Orthogonal Channel Isolation Theorem: Non-isomorphic irreducible channels have Hom_G(V, W) = 0
- Prime Eigenspace Decoupling Theorem: Prime-indexed tensor channels (p ≠ q) admit zero state leakage
-/

namespace Multiplicity.Representation

open Multiplicity.Quiver

/-- Representation of an action space G on a StateSpace M. -/
structure Rep (G : Type) (M : Type) where
  carrierState : StateSpace M
  action : G → LinearMap carrierState carrierState

/-- Intertwining operator (equivariant linear map) between representations V and W. -/
structure Intertwiner {G M N : Type} (V : Rep G M) (W : Rep G N) where
  toLinearMap : LinearMap V.carrierState W.carrierState
  equivariant : ∀ (g : G) (x : M),
    toLinearMap.toFun ((V.action g).toFun x) = (W.action g).toFun (toLinearMap.toFun x)

/-- Invariant subspace under a representation V. -/
structure InvariantSubspace {G M : Type} (V : Rep G M) where
  carrier : M → Prop
  contains_zero : carrier V.carrierState.zero
  closed_add : ∀ x y : M, carrier x → carrier y → carrier (V.carrierState.add x y)
  closed_smul : ∀ (c : Int) (x : M), carrier x → carrier (V.carrierState.smul c x)
  invariant : ∀ (g : G) (x : M), carrier x → carrier ((V.action g).toFun x)

/-- The kernel of an intertwining operator is an invariant subspace. -/
def kerIntertwiner {G M N : Type} (V : Rep G M) (W : Rep G N) (f : Intertwiner V W) :
    InvariantSubspace V where
  carrier := fun x => f.toLinearMap.toFun x = W.carrierState.zero
  contains_zero := linear_map_zero V.carrierState W.carrierState f.toLinearMap
  closed_add := by
    intro x y hx hy
    change f.toLinearMap.toFun (V.carrierState.add x y) = W.carrierState.zero
    rw [f.toLinearMap.map_add, hx, hy]
    exact W.carrierState.add_zero W.carrierState.zero
  closed_smul := by
    intro c x hx
    change f.toLinearMap.toFun (V.carrierState.smul c x) = W.carrierState.zero
    rw [f.toLinearMap.map_smul, hx]
    exact stateSpace_smul_zero W.carrierState c
  invariant := by
    intro g x hx
    change f.toLinearMap.toFun ((V.action g).toFun x) = W.carrierState.zero
    rw [f.equivariant g x, hx]
    exact linear_map_zero W.carrierState W.carrierState (W.action g)

/-- The range (image) of an intertwining operator is an invariant subspace. -/
def rangeIntertwiner {G M N : Type} (V : Rep G M) (W : Rep G N) (f : Intertwiner V W) :
    InvariantSubspace W where
  carrier := fun y => ∃ x, f.toLinearMap.toFun x = y
  contains_zero := ⟨V.carrierState.zero, linear_map_zero V.carrierState W.carrierState f.toLinearMap⟩
  closed_add := by
    intro y1 y2 ⟨x1, h1⟩ ⟨x2, h2⟩
    refine ⟨V.carrierState.add x1 x2, ?_⟩
    rw [f.toLinearMap.map_add, h1, h2]
  closed_smul := by
    intro c y ⟨x, h⟩
    refine ⟨V.carrierState.smul c x, ?_⟩
    rw [f.toLinearMap.map_smul, h]
  invariant := by
    intro g y ⟨x, h⟩
    refine ⟨(V.action g).toFun x, ?_⟩
    rw [f.equivariant g x, h]

/-- Definition of irreducibility: only trivial invariant subspaces exist. -/
def IsIrreducible {G M : Type} (V : Rep G M) : Prop :=
  ∀ (S : InvariantSubspace V),
    (∀ x, S.carrier x ↔ x = V.carrierState.zero) ∨
    (∀ x, S.carrier x ↔ True)

/-- Morphism is an embedding (injective) if kernel is trivial. -/
def IsInjectiveIntertwiner {G M N : Type} (V : Rep G M) (W : Rep G N) (f : Intertwiner V W) : Prop :=
  ∀ x y, f.toLinearMap.toFun x = f.toLinearMap.toFun y → x = y

/-- Morphism is surjective if range is entire space. -/
def IsSurjectiveIntertwiner {G M N : Type} (V : Rep G M) (W : Rep G N) (f : Intertwiner V W) : Prop :=
  ∀ y, ∃ x, f.toLinearMap.toFun x = y

/-- Schur's Dichotomy Lemma: An intertwiner between irreducibles is either zero or an isomorphism. -/
theorem schurs_lemma_dichotomy {G M N : Type} {V : Rep G M} {W : Rep G N}
    (hV : IsIrreducible V) (hW : IsIrreducible W) (f : Intertwiner V W) :
    (∀ x, f.toLinearMap.toFun x = W.carrierState.zero) ∨
    ((∀ x, (kerIntertwiner V W f).carrier x ↔ x = V.carrierState.zero) ∧
     (∀ y, (rangeIntertwiner V W f).carrier y ↔ True)) := by
  cases hV (kerIntertwiner V W f) with
  | inr h_ker_all =>
    -- Kernel is all of V, so f(x) = 0 for all x
    left
    intro x
    have h_true : (kerIntertwiner V W f).carrier x := (h_ker_all x).mpr trivial
    exact h_true
  | inl h_ker_zero =>
    cases hW (rangeIntertwiner V W f) with
    | inl h_range_zero =>
      -- Range is only zero, so f(x) = 0 for all x
      left
      intro x
      have hr : (rangeIntertwiner V W f).carrier (f.toLinearMap.toFun x) := ⟨x, rfl⟩
      exact (h_range_zero (f.toLinearMap.toFun x)).mp hr
    | inr h_range_all =>
      -- Kernel is trivial and range is full -> isomorphism
      right
      exact ⟨h_ker_zero, h_range_all⟩

/-- Definition of isomorphism between representations. -/
def RepIsomorphism {G M N : Type} (V : Rep G M) (W : Rep G N) : Prop :=
  ∃ (f : Intertwiner V W),
    (∀ x, (kerIntertwiner V W f).carrier x ↔ x = V.carrierState.zero) ∧
    (∀ y, (rangeIntertwiner V W f).carrier y ↔ True)

/-- Orthogonal Channel Isolation: Between non-isomorphic irreducible representations,
every intertwining operator is identically zero. -/
theorem schur_orthogonal_isolation {G M N : Type} {V : Rep G M} {W : Rep G N}
    (hV : IsIrreducible V) (hW : IsIrreducible W)
    (h_non_iso : ¬ RepIsomorphism V W)
    (f : Intertwiner V W) :
    ∀ x, f.toLinearMap.toFun x = W.carrierState.zero := by
  cases schurs_lemma_dichotomy hV hW f with
  | inl h_zero => exact h_zero
  | inr h_iso =>
    exfalso
    exact h_non_iso ⟨f, h_iso⟩

/-! ## Prime Eigenspace Decoupling Theorem -/

/-- Prime channel 1D scaling action on Int. -/
def primeChannelAction (p : Int) : Rep Unit Int where
  carrierState := intStateSpace
  action := fun () => intScalingMap p

/-- Orthogonality of Prime Channels: If p ≠ q are distinct primes, any linear map
commuting with their respective channel operators is identically zero. -/
theorem prime_eigenspace_isolation (p q : Int) (hpq : p ≠ q)
    (f : LinearMap intStateSpace intStateSpace)
    (h_intertwine : ∀ x : Int, f.toFun (x * p) = (f.toFun x) * q) :
    ∀ x : Int, f.toFun x = 0 := by
  have hs_p := f.map_smul p 1
  dsimp [intStateSpace] at hs_p
  have h_xp : (1 : Int) * p = p := Int.one_mul p
  have h_px : p * (1 : Int) = p := Int.mul_one p
  rw [h_px] at hs_p
  have h_int_1 := h_intertwine 1
  rw [h_xp] at h_int_1
  have h_eq : p * f.toFun 1 = f.toFun 1 * q := by
    rw [← hs_p, h_int_1]
  have h_comm : p * f.toFun 1 = f.toFun 1 * p := Int.mul_comm p (f.toFun 1)
  rw [h_comm] at h_eq
  have h_sub : (f.toFun 1) * p - (f.toFun 1) * q = 0 := by omega
  rw [← Int.mul_sub] at h_sub
  have hpq_sub : p - q ≠ 0 := by omega
  have h_f1 : f.toFun 1 = 0 := by
    cases Int.mul_eq_zero.mp h_sub with
    | inl h0 => exact h0
    | inr h0 => contradiction
  intro x
  have hs_x := f.map_smul x 1
  dsimp [intStateSpace] at hs_x
  have h_x1 : x * (1 : Int) = x := Int.mul_one x
  rw [h_x1] at hs_x
  rw [hs_x, h_f1, Int.mul_zero]

end Multiplicity.Representation
