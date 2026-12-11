import PIRTM.Core.Expr

namespace PIRTM.Invariants

open PIRTM.Core

structure Envelope where
  version : String
  sourceDigest : String
  primeRegistry : PrimeRegistry
  expr : PirtmExpr
  modelDigest : String

def verifyEnvelope (env : Envelope) : Bool :=
  env.modelDigest == modeledSeal env.expr env.primeRegistry

def computeSourceModel (sourceText : String) : String :=
  "model-source(" ++ sourceText ++ ")"

theorem pirtm_envelope_integrity :
    ∀ env : Envelope, verifyEnvelope env = true →
      env.modelDigest = modeledSeal env.expr env.primeRegistry := by
  intro env h
  simpa [verifyEnvelope] using h

theorem pirtm_envelope_payload_integrity :
    ∀ env : Envelope, verifyEnvelope env = true →
      env.modelDigest = "model-seal(" ++ canonicalModelText env.expr env.primeRegistry ++ ")" := by
  intro env h
  simpa [modeledSeal] using pirtm_envelope_integrity env h

end PIRTM.Invariants
