/-- PIRTM Expression Operations -/
/- Canonical JSON serialization and SHA-256 sealing -/

namespace PIRTM.Core

open PIRTM.Core.Types

/- Canonical JSON representation of an expression and registry -/
def canonicalJson (expr : PirtmExpr) (registry : PrimeRegistry) : String :=
  -- In practice, this would use a deterministic JSON serializer
  -- For verification purposes, we model it as a string representation
  "{\"expr\":" ++ expr.toString ++ ",\"prime_registry\":" ++ registry.toString ++ "}"

/- SHA-256 seal of canonical bytes -/
def seal (expr : PirtmExpr) (registry : PrimeRegistry) : String :=
  -- Modeled as a deterministic hash function
  -- In practice: SHA256(canonicalJson expr registry)
  "sha256(" ++ canonicalJson expr registry ++ ")"

def sealHex (expr : PirtmExpr) (registry : PrimeRegistry) : String :=
  seal expr registry

/- PIRTM Envelope structure matching Rust -/
structure PirtmEnvelope where
  version        : String
  sourceDigest   : String
  primeRegistry  : PrimeRegistry
  expr           : PirtmExpr
  crmfDigest     : String

def makeEnvelope (sourceText : String) (expr : PirtmExpr) (registry : PrimeRegistry) : PirtmEnvelope :=
  { version := "0.1.0"
    sourceDigest := "sha256(" ++ sourceText ++ ")"
    primeRegistry := registry
    expr := expr
    crmfDigest := sealHex expr registry }

def verifyIntegrity (env : PirtmEnvelope) : Bool :=
  env.crmfDigest = sealHex env.expr env.primeRegistry

end PIRTM.Core