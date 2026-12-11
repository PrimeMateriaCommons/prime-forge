import PIRTM.Core.Types

namespace PIRTM.Core

def canonicalModelText (expr : PirtmExpr) (registry : PrimeRegistry) : String :=
  reprStr (expr, registry)

def modeledSeal (expr : PirtmExpr) (registry : PrimeRegistry) : String :=
  "model-seal(" ++ canonicalModelText expr registry ++ ")"

structure PirtmEnvelope where
  version : String
  sourceDigest : String
  primeRegistry : PrimeRegistry
  expr : PirtmExpr
  modelDigest : String

def makeEnvelope (sourceText : String) (expr : PirtmExpr)
    (registry : PrimeRegistry) : PirtmEnvelope :=
  { version := "0.1.0"
    sourceDigest := "model-source(" ++ sourceText ++ ")"
    primeRegistry := registry
    expr := expr
    modelDigest := modeledSeal expr registry }

def verifyIntegrity (env : PirtmEnvelope) : Bool :=
  env.modelDigest == modeledSeal env.expr env.primeRegistry

end PIRTM.Core
