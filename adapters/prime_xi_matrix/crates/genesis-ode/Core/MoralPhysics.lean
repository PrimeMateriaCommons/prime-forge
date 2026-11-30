/-
  Core.MoralPhysics — testimony as a lawful operator, dignity current `J_dignity`,
  and `κ = 0` decoupling.

  ADR-0171 workstream D9. Governance testimony is modelled as a graph of weighted
  edges. Two laws are required:

  * **Revocation severs edges.** Removing a testimony removes it from the active
    graph; promotion of a testimony adds it and never decreases the dignity
    current when its weight is nonnegative.
  * **`κ = 0` decouples the tensor.** A testimony with coupling `κ = 0` contributes
    nothing to aggregation, so a graph of fully decoupled edges carries no
    transported dignity.

  The dignity operator is lawful: it is additive (`testify_compose`), fixes all
  nodes but its target (`testify_nowhere_else`), and has `0` as identity
  (`testify_zero`). Every theorem is discharged without `sorry`.
-/
namespace P2CCore

/-! ## Testimony graph -/

/-- A directed, weighted testimony edge carrying a coupling `κ`. -/
structure Testimony where
  source : Nat
  target : Nat
  weight : Int
  kappa : Int
  deriving DecidableEq, Repr

/-- The active testimony graph. -/
structure TestimonyGraph where
  edges : List Testimony
  deriving Repr

/-- Revoke a testimony: remove it from the active graph. -/
def TestimonyGraph.revoke (g : TestimonyGraph) (t : Testimony) : TestimonyGraph :=
  { edges := g.edges.filter (fun s => decide (s ≠ t)) }

/-- **Revocation severs the edge**: the testimony is no longer active. -/
theorem revocation_severs (g : TestimonyGraph) (t : Testimony) :
    t ∉ (g.revoke t).edges := by
  simp [TestimonyGraph.revoke]

/-- Promote a testimony: add it to the active graph. -/
def TestimonyGraph.promote (g : TestimonyGraph) (t : Testimony) : TestimonyGraph :=
  { edges := t :: g.edges }

/-- Promotion makes the testimony active. -/
theorem promote_adds (g : TestimonyGraph) (t : Testimony) : t ∈ (g.promote t).edges := by
  simp [TestimonyGraph.promote]

/-- The dignity current `J_dignity`: the sum of active testimony weights. -/
def Jdignity (g : TestimonyGraph) : Int := (g.edges.map Testimony.weight).sum

/-- Promoting a nonnegative-weight testimony never decreases the dignity current. -/
theorem promote_never_decreases (g : TestimonyGraph) (t : Testimony) (h : 0 ≤ t.weight) :
    Jdignity g ≤ Jdignity (g.promote t) := by
  simp only [Jdignity, TestimonyGraph.promote, List.map_cons, List.sum_cons]
  omega

/-! ## Testimony as a lawful operator on the dignity field -/

/-- The dignity field over `n` moral agents. -/
structure Morals (n : Nat) where
  current : Fin n → Int

/-- Pointwise equality of dignity fields. -/
@[ext] theorem Morals.ext {n : Nat} {a b : Morals n}
    (h : ∀ i, a.current i = b.current i) : a = b := by
  cases a; cases b
  simp only at h
  congr
  funext i
  exact h i

/-- The testimony operator: credit `w` to the target agent's dignity current. -/
def testify {n : Nat} (m : Morals n) (tgt : Fin n) (w : Int) : Morals n :=
  { current := fun i => if i = tgt then m.current i + w else m.current i }

/-- The operator credits the target by exactly `w`. -/
theorem testify_at_target {n : Nat} (m : Morals n) (tgt : Fin n) (w : Int) :
    (testify m tgt w).current tgt = m.current tgt + w := by
  simp [testify]

/-- The operator leaves every other agent unchanged. -/
theorem testify_nowhere_else {n : Nat} (m : Morals n) (tgt : Fin n) (w : Int)
    (i : Fin n) (h : i ≠ tgt) :
    (testify m tgt w).current i = m.current i := by
  simp [testify, h]

/-- `0` is the identity testimony. -/
theorem testify_zero {n : Nat} (m : Morals n) (tgt : Fin n) :
    testify m tgt 0 = m := by
  ext i; by_cases h : i = tgt <;> simp [testify, h]

/-- The operator is additive: two credits to the same target compose. -/
theorem testify_compose {n : Nat} (m : Morals n) (tgt : Fin n) (w1 w2 : Int) :
    testify (testify m tgt w2) tgt w1 = testify m tgt (w1 + w2) := by
  ext i; by_cases h : i = tgt <;> simp [testify, h]; omega

/-! ## `κ = 0` decoupling -/

/-- Coupled aggregation: a tensor of the given amplitude is transported only when
    the coupling is nonzero. -/
def aggregateCoupled (kappa : Int) (amplitude : Int) : Int :=
  if kappa = 0 then 0 else kappa * amplitude

/-- `κ = 0` excludes the tensor from aggregation. -/
theorem kappa_zero_excludes_tensor (amplitude : Int) :
    aggregateCoupled 0 amplitude = 0 := by
  simp [aggregateCoupled]

/-- `κ = 0` decouples: the aggregate is independent of the tensor amplitude. -/
theorem kappa_zero_decouples (a b : Int) :
    aggregateCoupled 0 a = aggregateCoupled 0 b := by
  simp [aggregateCoupled]

/-- The aggregate contribution of a testimony edge. -/
def Testimony.contribution (t : Testimony) : Int :=
  aggregateCoupled t.kappa t.weight

/-- A decoupled edge contributes nothing. -/
theorem zero_kappa_edge_excluded (t : Testimony) (h : t.kappa = 0) :
    t.contribution = 0 := by
  simp [Testimony.contribution, h, aggregateCoupled]

/-- The aggregate transported dignity of a graph. -/
def aggregateDignity (g : TestimonyGraph) : Int :=
  (g.edges.map Testimony.contribution).sum

/-- **Noetherian validator**: a graph whose edges are all decoupled (`κ = 0`)
    carries no transported dignity. -/
theorem all_zero_kappa_excludes (edges : List Testimony)
    (h : ∀ t ∈ edges, t.kappa = 0) :
    (edges.map Testimony.contribution).sum = 0 := by
  induction edges with
  | nil => simp
  | cons x xs ih =>
    simp only [List.map_cons, List.sum_cons]
    have hx : x.kappa = 0 := h x (by simp)
    have hxs : ∀ t ∈ xs, t.kappa = 0 := fun t ht => h t (by simp [ht])
    rw [zero_kappa_edge_excluded x hx, ih hxs]
    simp

end P2CCore
