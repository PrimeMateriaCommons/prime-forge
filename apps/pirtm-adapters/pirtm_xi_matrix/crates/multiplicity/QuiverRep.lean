/-!
# Multiplicity.QuiverRep — Quiver Representation Formalization (ADR-0177 QR1)

Zero-mathlib, zero-sorry formalization of quivers and quiver representations
within the Multiplicity Theory framework:
- Directed graphs (quivers) over vertex and arrow types
- State spaces as discrete integer modules
- Linear transition maps along quiver arrows
- Morphisms of quiver representations (natural transformations)
- Preservation of commutativity along arrow transitions
- Composition and identity of quiver representation morphisms
- Concrete 1D potential state propagation instance
-/

namespace Multiplicity.Quiver

/-- A quiver Q consists of a type of vertices V and arrows E with source and target maps. -/
structure Quiver (V : Type) (E : Type) where
  source : E → V
  target : E → V

/-- Discrete state space over the integer ring (zero-mathlib module). -/
structure StateSpace (M : Type) where
  zero : M
  add : M → M → M
  neg : M → M
  smul : Int → M → M
  add_assoc : ∀ a b c : M, add (add a b) c = add a (add b c)
  zero_add : ∀ a : M, add zero a = a
  add_zero : ∀ a : M, add a zero = a
  add_left_neg : ∀ a : M, add (neg a) a = zero
  add_comm : ∀ a b : M, add a b = add b a
  one_smul : ∀ a : M, smul 1 a = a
  mul_smul : ∀ c d : Int, ∀ a : M, smul (c * d) a = smul c (smul d a)
  smul_add : ∀ c : Int, ∀ a b : M, smul c (add a b) = add (smul c a) (smul c b)
  add_smul : ∀ c d : Int, ∀ a : M, smul (c + d) a = add (smul c a) (smul d a)

/-- Linear map between two StateSpaces. -/
structure LinearMap {M N : Type} (S_M : StateSpace M) (S_N : StateSpace N) where
  toFun : M → N
  map_add : ∀ x y : M, toFun (S_M.add x y) = S_N.add (toFun x) (toFun y)
  map_smul : ∀ (c : Int) (x : M), toFun (S_M.smul c x) = S_N.smul c (toFun x)

/-- Smul on zero produces zero in any StateSpace. -/
theorem stateSpace_smul_zero {M : Type} (S : StateSpace M) (c : Int) : S.smul c S.zero = S.zero := by
  have h_add : S.add S.zero S.zero = S.zero := S.zero_add S.zero
  have h1 : S.smul c S.zero = S.add (S.smul c S.zero) (S.smul c S.zero) := by
    have hsm := S.smul_add c S.zero S.zero
    rw [← hsm, h_add]
  have h_cancel : S.add (S.neg (S.smul c S.zero)) (S.smul c S.zero) =
                  S.add (S.neg (S.smul c S.zero)) (S.add (S.smul c S.zero) (S.smul c S.zero)) := by
    congr 1
  rw [S.add_left_neg] at h_cancel
  rw [← S.add_assoc, S.add_left_neg, S.zero_add] at h_cancel
  exact h_cancel.symm

/-- Linear map maps zero to zero. -/
theorem linear_map_zero {M N : Type} (S_M : StateSpace M) (S_N : StateSpace N)
    (f : LinearMap S_M S_N) : f.toFun S_M.zero = S_N.zero := by
  have h1 : f.toFun (S_M.smul 0 S_M.zero) = S_N.smul 0 (f.toFun S_M.zero) := f.map_smul 0 S_M.zero
  have h2 := stateSpace_smul_zero S_M 0
  have h3 : S_N.smul 0 (f.toFun S_M.zero) = S_N.zero := by
    have hsm := S_N.add_smul 0 0 (f.toFun S_M.zero)
    have h_cancel : S_N.add (S_N.neg (S_N.smul 0 (f.toFun S_M.zero))) (S_N.smul 0 (f.toFun S_M.zero)) =
                    S_N.add (S_N.neg (S_N.smul 0 (f.toFun S_M.zero))) (S_N.add (S_N.smul 0 (f.toFun S_M.zero)) (S_N.smul 0 (f.toFun S_M.zero))) := by
      congr 1
    rw [S_N.add_left_neg] at h_cancel
    rw [← S_N.add_assoc, S_N.add_left_neg, S_N.zero_add] at h_cancel
    exact h_cancel.symm
  rw [h2] at h1
  rw [h3] at h1
  exact h1

/-- Identity linear map. -/
def idLinearMap {M : Type} (S : StateSpace M) : LinearMap S S where
  toFun := id
  map_add := fun _ _ => rfl
  map_smul := fun _ _ => rfl

/-- Composition of linear maps. -/
def compLinearMap {M N P : Type} {S_M : StateSpace M} {S_N : StateSpace N} {S_P : StateSpace P}
    (g : LinearMap S_N S_P) (f : LinearMap S_M S_N) : LinearMap S_M S_P where
  toFun := g.toFun ∘ f.toFun
  map_add := by
    intro x y
    dsimp [Function.comp]
    rw [f.map_add, g.map_add]
  map_smul := by
    intro c x
    dsimp [Function.comp]
    rw [f.map_smul, g.map_smul]

/-- A Quiver Representation assigns a state space to each vertex and a linear transition to each arrow. -/
structure QuiverRep {V E : Type} (Q : Quiver V E) where
  vertexSpace : V → Type
  spaceInst : ∀ v, StateSpace (vertexSpace v)
  arrowMap : ∀ e : E, LinearMap (spaceInst (Q.source e)) (spaceInst (Q.target e))

/-- Morphism of Quiver Representations (Natural Transformation between functors). -/
structure QuiverHom {V E : Type} {Q : Quiver V E} (R S : QuiverRep Q) where
  homComponent : ∀ v : V, LinearMap (R.spaceInst v) (S.spaceInst v)
  commutes : ∀ e : E, ∀ x : R.vertexSpace (Q.source e),
    (S.arrowMap e).toFun ((homComponent (Q.source e)).toFun x) =
    (homComponent (Q.target e)).toFun ((R.arrowMap e).toFun x)

/-- Identity morphism of a quiver representation. -/
def idQuiverHom {V E : Type} {Q : Quiver V E} (R : QuiverRep Q) : QuiverHom R R where
  homComponent := fun v => idLinearMap (R.spaceInst v)
  commutes := fun _ _ => rfl

/-- Composition of quiver representation morphisms. -/
def compQuiverHom {V E : Type} {Q : Quiver V E} {R S T : QuiverRep Q}
    (g : QuiverHom S T) (f : QuiverHom R S) : QuiverHom R T where
  homComponent := fun v => compLinearMap (g.homComponent v) (f.homComponent v)
  commutes := by
    intro e x
    dsimp [compLinearMap, Function.comp]
    rw [g.commutes e ((f.homComponent (Q.source e)).toFun x)]
    rw [f.commutes e x]

/-- Morphism composition is associative. -/
theorem compQuiverHom_assoc {V E : Type} {Q : Quiver V E} {R S T U : QuiverRep Q}
    (h : QuiverHom T U) (g : QuiverHom S T) (f : QuiverHom R S) :
    compQuiverHom (compQuiverHom h g) f = compQuiverHom h (compQuiverHom g f) := by
  rfl

/-- Left identity for quiver morphism composition. -/
theorem compQuiverHom_id_left {V E : Type} {Q : Quiver V E} {R S : QuiverRep Q}
    (f : QuiverHom R S) : compQuiverHom (idQuiverHom S) f = f := by
  cases f
  rfl

/-- Right identity for quiver morphism composition. -/
theorem compQuiverHom_id_right {V E : Type} {Q : Quiver V E} {R S : QuiverRep Q}
    (f : QuiverHom R S) : compQuiverHom f (idQuiverHom R) = f := by
  cases f
  rfl

/-! ## Concrete 1D State Potential Representation -/

/-- Standard StateSpace structure on `Int`. -/
def intStateSpace : StateSpace Int where
  zero := 0
  add := (· + ·)
  neg := (- ·)
  smul := (· * ·)
  add_assoc := Int.add_assoc
  zero_add := Int.zero_add
  add_zero := Int.add_zero
  add_left_neg := Int.add_left_neg
  add_comm := Int.add_comm
  one_smul := Int.one_mul
  mul_smul := Int.mul_assoc
  smul_add := Int.mul_add
  add_smul := Int.add_mul

/-- Bounded 1D scaling arrow transition map on `Int`. -/
def intScalingMap (weight : Int) : LinearMap intStateSpace intStateSpace where
  toFun := fun x => x * weight
  map_add := by
    intro x y
    dsimp [intStateSpace]
    exact Int.add_mul x y weight
  map_smul := by
    intro c x
    dsimp [intStateSpace]
    exact Int.mul_assoc c x weight

/-- Zero potential maps to zero potential under any linear arrow transition. -/
theorem intScalingMap_zero (weight : Int) :
    (intScalingMap weight).toFun 0 = 0 := by
  dsimp [intScalingMap]
  exact Int.zero_mul weight

/-- Helper: bounded absolute value implies bounded integer value. -/
theorem natAbs_le_of_nonneg_bound (a b : Int) (hb : 0 ≤ b) (h : a.natAbs ≤ b.natAbs) : a ≤ b := by
  have hb_eq : (b.natAbs : Int) = b := Int.natAbs_of_nonneg hb
  have h_le : (a.natAbs : Int) ≤ (b.natAbs : Int) := Int.ofNat_le.mpr h
  cases Int.le_total 0 a with
  | inl ha =>
    have ha_eq : (a.natAbs : Int) = a := Int.natAbs_of_nonneg ha
    omega
  | inr ha =>
    omega

/-- Bounded transition respects capacity invariant. -/
theorem intScalingMap_bounded (weight x bound : Int)
    (h_pos : 0 ≤ bound)
    (h_bound : (x * weight).natAbs ≤ bound.natAbs) :
    (intScalingMap weight).toFun x ≤ bound := by
  dsimp [intScalingMap]
  exact natAbs_le_of_nonneg_bound (x * weight) bound h_pos h_bound

end Multiplicity.Quiver
