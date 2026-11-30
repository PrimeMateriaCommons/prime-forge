/-
  HardConstraints.lean: Non-Tradeable Invariant Hard Constraints (Appendix E)
  Specification: docs/The Multiplicity Corpus.md §7 & Appendix E
  Decouples non-tradeable ethical/structural invariants from weighted scalar compensation.
-/

namespace HardConstraints

inductive InvariantStatus : Type
  | satisfied : InvariantStatus
  | violated (reason : String) : InvariantStatus
deriving DecidableEq, Repr

-- Hard Constraint 1: Axiom Purity (Zero Forbidden Axioms)
def checkAxiomPurity (hasForbiddenAxiom : Bool) : InvariantStatus :=
  if hasForbiddenAxiom then
    InvariantStatus.violated "Axiom purity violation: forbidden axiom detected"
  else
    InvariantStatus.satisfied

-- Hard Constraint 2: Non-Erasure Gain Threshold (tau_NE = 1/2)
def checkNonErasure (inNormSquared outNormSquared : Nat) : InvariantStatus :=
  if 4 * outNormSquared >= inNormSquared then
    InvariantStatus.satisfied
  else
    InvariantStatus.violated "Non-erasure violation: transformation nullified active testimony"

-- Hard Constraint 3: Fail-Closed Silence Default (Empty-Set Admitted Cone)
def checkSilenceDefault (emptyAdmittedCone : Bool) (emittedAxiomCount : Nat) : InvariantStatus :=
  if emptyAdmittedCone && emittedAxiomCount > 0 then
    InvariantStatus.violated "Silence violation: emitted axioms under empty admitted cone"
  else
    InvariantStatus.satisfied

-- Strict Conjunction Invariant: All hard constraints must be satisfied simultaneously
theorem hard_constraints_strict_conjunction (c1 c2 c3 : Bool) :
    (c1 && c2 && c3 = true) ↔ (c1 = true ∧ c2 = true ∧ c3 = true) := by
  cases c1 <;> cases c2 <;> cases c3 <;> decide

#print axioms hard_constraints_strict_conjunction

end HardConstraints
