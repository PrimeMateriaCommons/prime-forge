namespace P2CCore

/--
  Pure Lean 4 Core Module for ADR-058 Formal Header Envelope Grammar.
  Zero-Mathlib compliant. Axiom-clean.

  Defines the envelope statement inductive classification and proves that
  only valid envelope declarations (matrix, lambdas, theorem, import, ensemble)
  are accepted in the packaging header block.
--/

inductive EnvelopeStmtKind where
  | Matrix
  | Lambdas
  | Theorem
  | Import
  | Ensemble
  | InvalidAppCode
  deriving Repr, DecidableEq

def isAllowedHeaderStmt : EnvelopeStmtKind → Bool
  | EnvelopeStmtKind.Matrix => true
  | EnvelopeStmtKind.Lambdas => true
  | EnvelopeStmtKind.Theorem => true
  | EnvelopeStmtKind.Import => true
  | EnvelopeStmtKind.Ensemble => true
  | EnvelopeStmtKind.InvalidAppCode => false

theorem invalid_app_code_quarantined :
    isAllowedHeaderStmt EnvelopeStmtKind.InvalidAppCode = false := by
  rfl

theorem allowed_header_stmts_verified (k : EnvelopeStmtKind)
    (h : k ≠ EnvelopeStmtKind.InvalidAppCode) :
    isAllowedHeaderStmt k = true := by
  cases k <;> try rfl
  · contradiction

end P2CCore
