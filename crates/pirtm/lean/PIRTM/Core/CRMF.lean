import PIRTM.Core.Expr

namespace PIRTM.Core

def canonicalModelBytes (expr : PirtmExpr) (registry : PrimeRegistry) : List Nat :=
  (canonicalModelText expr registry).toUTF8.data.toList.map UInt8.toNat

def verifyEnvelopeIntegrity (env : PirtmEnvelope) : Bool :=
  env.modelDigest == modeledSeal env.expr env.primeRegistry

end PIRTM.Core
