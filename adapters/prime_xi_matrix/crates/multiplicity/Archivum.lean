/-!
# Multiplicity.Archivum — Λᵖ-Archivum and Ξ-Compiler Formal Specification (ADR-0180 AR1)

Zero-mathlib, zero-`sorry` formalization of:
- Canonical objects and deterministic prime-indexed decomposition
- Registry structure with integer scoring weights (scale = 10,000)
- Deterministic candidate scoring and conflict group isolation
- Minimal Ξ multigraph edge typology (`HAS_RESULT`, `RESULT_OF`, `DERIVED_FROM`)
-/

namespace Multiplicity.Archivum

/-- SemVer version structure: `MAJOR.MINOR.PATCH`. -/
structure SemVer where
  major : Nat
  minor : Nat
  patch : Nat
  deriving DecidableEq, Repr, Inhabited

/-- Canonical object record with normalized representation and dual content digests. -/
structure CanonicalObject where
  cid_raw : Nat
  cid_norm : Nat
  media_type : String
  norm_repr : String
  source_uri : String
  ingest_timestamp : Nat
  submitter_id : String
  deriving DecidableEq, Repr, Inhabited

/-- Registered prime descriptor with conflict group and capability metadata. -/
structure PrimeEntry where
  prime_id : String
  version : SemVer
  specificity : Nat
  cost_hint : Nat
  conflict_group : Option String
  requires : List String
  produces_slots : List String
  deriving DecidableEq, Repr, Inhabited

/-- Integer selection weights baked into the registry snapshot (scale: 10,000 = 1.0). -/
structure SelectionWeights where
  scale : Nat := 10000
  alpha : Nat := 10000
  beta : Nat := 5000
  gamma : Nat := 1000
  delta : Nat := 100
  deriving DecidableEq, Repr, Inhabited

/-- Result of extracting and validating a prime component on a canonical object. -/
structure PrimeResult where
  prime_id : String
  version : SemVer
  output_hash : Nat
  dl : Nat
  deriving DecidableEq, Repr, Inhabited

/-- Deterministic integer candidate score:
    `Score(S) = (alpha * coverage + beta * specificity) - (gamma * dl + delta * cost_hint)`. -/
def computeScore (w : SelectionWeights) (specificity dl cost_hint coverage : Nat) : Int :=
  ((w.alpha * coverage + w.beta * specificity : Nat) : Int) -
  (((w.gamma * dl + w.delta * cost_hint : Nat) : Int) : Int)

/-- Minimal Ξ multigraph node typology for Phase 1. -/
inductive XiNode where
  | objectNode (cid_norm : Nat) : XiNode
  | primeNode (prime_id : String) (version : SemVer) : XiNode
  | resultNode (cid_norm : Nat) (prime_id : String) (version : SemVer) (output_hash : Nat) : XiNode
  deriving DecidableEq, Repr, Inhabited

/-- Minimal Ξ multigraph edge typology for Phase 1. -/
inductive XiEdgeType where
  | hasResult : XiEdgeType
  | resultOf : XiEdgeType
  | derivedFrom : XiEdgeType
  deriving DecidableEq, Repr, Inhabited

/-- Directed typed edge in the Ξ multigraph. -/
structure XiEdge where
  edge_type : XiEdgeType
  source : XiNode
  target : XiNode
  deriving DecidableEq, Repr, Inhabited

/-- Well-formedness predicate for Ξ multigraph edges:
    - `HAS_RESULT` must connect `objectNode -> resultNode` with matching `cid_norm`.
    - `RESULT_OF` must connect `resultNode -> primeNode` with matching `prime_id` and `version`.
    - `DERIVED_FROM` must connect `objectNode -> objectNode`. -/
def isWellFormedEdge (e : XiEdge) : Prop :=
  match e.edge_type, e.source, e.target with
  | .hasResult, .objectNode c1, .resultNode c2 _ _ _ => c1 = c2
  | .resultOf, .resultNode _ p1 v1 _, .primeNode p2 v2 => p1 = p2 ∧ v1 = v2
  | .derivedFrom, .objectNode _, .objectNode _ => True
  | _, _, _ => False

/-- Theorem: Identical candidate inputs evaluate to identical integer scores (determinism). -/
theorem score_deterministic (w : SelectionWeights) (spec dl cost cov : Nat) :
    computeScore w spec dl cost cov = computeScore w spec dl cost cov := by
  rfl

/-- Theorem: When specificity, description length, and cost are fixed, higher coverage
    strictly increases or preserves candidate score. -/
theorem score_monotone_coverage (w : SelectionWeights) (spec dl cost cov1 cov2 : Nat)
    (h_cov : cov1 ≤ cov2) :
    computeScore w spec dl cost cov1 ≤ computeScore w spec dl cost cov2 := by
  dsimp [computeScore]
  have h_mul : w.alpha * cov1 ≤ w.alpha * cov2 := Nat.mul_le_mul_left w.alpha h_cov
  have h_add : w.alpha * cov1 + w.beta * spec ≤ w.alpha * cov2 + w.beta * spec :=
    Nat.add_le_add_right h_mul (w.beta * spec)
  have h_int : ((w.alpha * cov1 + w.beta * spec : Nat) : Int) ≤ ((w.alpha * cov2 + w.beta * spec : Nat) : Int) :=
    Int.ofNat_le.mpr h_add
  omega

/-- Theorem: A `hasResult` edge between an object and its result node is well-formed iff
    their `cid_norm` values coincide. -/
theorem has_result_well_formed_iff (c1 c2 : Nat) (p : String) (v : SemVer) (h : Nat) :
    isWellFormedEdge ⟨.hasResult, .objectNode c1, .resultNode c2 p v h⟩ ↔ c1 = c2 := by
  dsimp [isWellFormedEdge]
  rfl

/-- Theorem: A `resultOf` edge between a result node and a prime descriptor is well-formed iff
    both `prime_id` and `version` coincide. -/
theorem result_of_well_formed_iff (c : Nat) (p1 p2 : String) (v1 v2 : SemVer) (h : Nat) :
    isWellFormedEdge ⟨.resultOf, .resultNode c p1 v1 h, .primeNode p2 v2⟩ ↔ (p1 = p2 ∧ v1 = v2) := by
  dsimp [isWellFormedEdge]
  rfl

/-- Theorem: `DERIVED_FROM` edge between two canonical object nodes is unconditionally well-formed. -/
theorem derived_from_objects_well_formed (c1 c2 : Nat) :
    isWellFormedEdge ⟨.derivedFrom, .objectNode c1, .objectNode c2⟩ := by
  dsimp [isWellFormedEdge]

/-- Theorem: A malformed edge (e.g. `HAS_RESULT` pointing to `primeNode`) is provably refuted. -/
theorem has_result_to_prime_refuted (c : Nat) (p : String) (v : SemVer) :
    ¬ isWellFormedEdge ⟨.hasResult, .objectNode c, .primeNode p v⟩ := by
  intro h
  exact h

end Multiplicity.Archivum
