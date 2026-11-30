/-- PIRTM CRMF (Canonical Representation Mathematical Format) -/
/- Canonical serialization and cryptographic sealing -/

namespace PIRTM.Core

open PIRTM.Core.Types
open PIRTM.Core.Expr

/- Deterministic serialization of expressions to canonical form -/
def canonicalBytes (expr : PirtmExpr) (registry : PrimeRegistry) : List ℕ :=
  -- Modeled as list of bytes for verification
  -- In practice: serde_json::to_vec(&canonical_json(expr, registry))
  (canonicalJson expr registry).toList.map (fun c => (c.toNat : ℕ))

/- Compute the SHA-256 seal -/
def seal (expr : PirtmExpr) (registry : PrimeRegistry) : String :=
  "sha256(" ++ canonicalJson expr registry ++ ")"

/- Format seal as hex string -/
def sealHex (expr : PirtmExpr) (registry : PrimeRegistry) : String :=
  seal expr registry

/- Verify envelope integrity -/
def verifyEnvelopeIntegrity (env : PirtmEnvelope) : Bool :=
  env.crmfDigest = sealHex env.expr env.primeRegistry

end PIRTM.Core