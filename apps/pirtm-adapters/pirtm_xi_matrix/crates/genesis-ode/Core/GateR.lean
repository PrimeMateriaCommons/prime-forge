/-
  Core.GateR — Gate R self-modification protocol and the Lobian Guard.

  ADR-0171 workstream D8. A self-modifying governance system must be able to
  change the mutable parameter vector `Θ` without ever being able to weaken the
  verification layer that admits those changes. This module formalises:

  * `Θ = {(A, E, T_DCGF, C, L, B)}` as the six mutable governance axes.
  * `ProposalTarget` as the disjoint sum of `Θ` axes and the compile-time
    immutable `VERIFICATION_LAYER_PARAMETERS`.
  * A four-phase commit protocol (`propose → review → authorize → commit`).
  * The Lobian Guard: any proposal targeting the verification layer raises
    `rejectedVerificationLocked` before any gate is consulted, and snapshot
    binding rejects proposals whose `snapshotHash` is stale.

  Every theorem below is discharged without `sorry`.
-/
namespace P2CCore

/-! ## The mutable parameter vector `Θ` -/

/-- The six mutable governance axes forming `Θ = {(A, E, T_DCGF, C, L, B)}`. -/
inductive ThetaAxis where
  | A | E | TDCGF | C | L | B
  deriving DecidableEq, Repr

/-- The enumeration of every `Θ` axis, in canonical order. -/
def ThetaAxis.all : List ThetaAxis := [A, E, TDCGF, C, L, B]

/-- `ThetaAxis.all` is exhaustive: every axis appears in the list. -/
theorem ThetaAxis.all_complete (a : ThetaAxis) : a ∈ ThetaAxis.all := by
  cases a <;> simp [ThetaAxis.all]

/-- A proposal target is either a mutable `Θ` axis or the immutable
    verification layer. -/
inductive ProposalTarget where
  | theta (axis : ThetaAxis)
  | verificationLayer
  deriving DecidableEq, Repr

/-- Decidable classifier: is this target the immutable verification layer? -/
def ProposalTarget.isVerificationLayer : ProposalTarget → Bool
  | .verificationLayer => true
  | .theta _ => false

/-- `Θ` is disjoint from the verification layer: no `Θ` axis is the
    verification layer (Gate R "disjointness" obligation). -/
theorem theta_disjoint_from_verification (axis : ThetaAxis) :
    ProposalTarget.isVerificationLayer (.theta axis) = false := rfl

/-! ## Four-phase commit protocol -/

/-- The four ordered phases of a Gate R proposal. -/
inductive Phase where
  | propose | review | authorize | commit
  deriving DecidableEq, Repr

/-- Position of a phase in the protocol order. -/
def Phase.rank : Phase → Nat
  | propose => 0 | review => 1 | authorize => 2 | commit => 3

/-- Advance one step along the protocol; `none` at `commit`. -/
def Phase.next : Phase → Option Phase
  | propose => some review
  | review => some authorize
  | authorize => some commit
  | commit => none

/-- The complete phase enumeration. -/
def Phase.all : List Phase := [propose, review, authorize, commit]

/-- `Phase.all` is exhaustive. -/
theorem Phase.all_complete (p : Phase) : p ∈ Phase.all := by
  cases p <;> simp [Phase.all]

/-- `commit` is only reachable from `authorize`: the protocol cannot skip a
    phase. -/
theorem commit_requires_authorize (p : Phase) (h : Phase.next p = some Phase.commit) :
    p = Phase.authorize := by
  cases p with
  | propose => simp [Phase.next] at h
  | review => simp [Phase.next] at h
  | authorize => rfl
  | commit => simp [Phase.next] at h

/-- Every transition strictly increases the phase rank by one. -/
theorem next_rank (p q : Phase) (h : Phase.next p = some q) : q.rank = p.rank + 1 := by
  cases p <;> simp [Phase.next] at h <;> (subst h; rfl)

/-! ## Store, proposals, and the Gate R decision -/

/-- The committed governance state, identified by its snapshot hash. -/
structure Store where
  snapshotHash : Nat
  deriving Repr

/-- A Gate R self-modification proposal. -/
structure Proposal where
  target : ProposalTarget
  snapshotHash : Nat
  phase : Phase
  deriving Repr

/-- Outcome of evaluating a proposal against a store. -/
inductive GateRDecision where
  | accepted
  | rejectedStaleSnapshot
  | rejectedVerificationLocked
  | rejectedPhaseIncomplete
  deriving DecidableEq, Repr

/-- Evaluate a proposal. The Lobian Guard short-circuits any verification-layer
    target; otherwise the four-phase protocol and snapshot binding apply. -/
def evaluateProposal (store : Store) (p : Proposal) : GateRDecision :=
  if p.target.isVerificationLayer then
    GateRDecision.rejectedVerificationLocked
  else if p.phase = Phase.commit then
    if p.snapshotHash = store.snapshotHash then GateRDecision.accepted
    else GateRDecision.rejectedStaleSnapshot
  else GateRDecision.rejectedPhaseIncomplete

/-! ## Lobian Guard obligations -/

/-- Any proposal targeting the verification layer is locked before any gate is
    consulted. -/
theorem verification_layer_locked (store : Store) (p : Proposal)
    (h : p.target.isVerificationLayer = true) :
    evaluateProposal store p = GateRDecision.rejectedVerificationLocked := by
  simp [evaluateProposal, h]

/-- A proposal targeting a mutable `Θ` axis is never locked. -/
theorem theta_target_never_locked (store : Store) (axis : ThetaAxis) (p : Proposal)
    (ht : p.target = ProposalTarget.theta axis) :
    evaluateProposal store p ≠ GateRDecision.rejectedVerificationLocked := by
  have hf : p.target.isVerificationLayer = false := by rw [ht]; rfl
  unfold evaluateProposal
  rw [hf]
  simp only [Bool.false_eq_true, ite_false]
  by_cases hc : p.phase = Phase.commit <;> by_cases hs : p.snapshotHash = store.snapshotHash <;>
    simp [hc, hs]

/-! ## Snapshot binding obligations -/

/-- A proposal is only accepted at the `commit` phase. -/
theorem accepted_implies_commit (store : Store) (p : Proposal)
    (h : evaluateProposal store p = GateRDecision.accepted) : p.phase = Phase.commit := by
  unfold evaluateProposal at h
  cases hiv : p.target.isVerificationLayer with
  | true => simp [hiv] at h
  | false =>
    simp only [hiv, Bool.false_eq_true, ite_false] at h
    by_cases hc : p.phase = Phase.commit
    · exact hc
    · simp [hc] at h

/-- An accepted proposal never targets the verification layer. -/
theorem accepted_never_targets_verification (store : Store) (p : Proposal)
    (h : evaluateProposal store p = GateRDecision.accepted) :
    p.target.isVerificationLayer = false := by
  unfold evaluateProposal at h
  cases hiv : p.target.isVerificationLayer with
  | true => simp [hiv] at h
  | false => rfl

/-- A `Θ` proposal committed against a stale snapshot is rejected. -/
theorem stale_snapshot_rejected (store : Store) (axis : ThetaAxis) (p : Proposal)
    (ht : p.target = ProposalTarget.theta axis) (hc : p.phase = Phase.commit)
    (hs : p.snapshotHash ≠ store.snapshotHash) :
    evaluateProposal store p = GateRDecision.rejectedStaleSnapshot := by
  have hiv : p.target.isVerificationLayer = false := by rw [ht]; rfl
  unfold evaluateProposal
  rw [hiv]
  simp only [Bool.false_eq_true, ite_false]
  rw [ite_eq_left hc]
  rw [ite_eq_right hs]

/-- A `Θ` proposal committed against the current snapshot is accepted. -/
theorem fresh_snapshot_commits (store : Store) (axis : ThetaAxis) (p : Proposal)
    (ht : p.target = ProposalTarget.theta axis) (hc : p.phase = Phase.commit)
    (hs : p.snapshotHash = store.snapshotHash) :
    evaluateProposal store p = GateRDecision.accepted := by
  have hiv : p.target.isVerificationLayer = false := by rw [ht]; rfl
  unfold evaluateProposal
  rw [hiv]
  simp only [Bool.false_eq_true, ite_false]
  rw [ite_eq_left hc]
  rw [ite_eq_left hs]

end P2CCore
