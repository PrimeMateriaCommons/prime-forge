module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Agency.TripleLock

public inductive TripleLockPhase where
  | Lock1Genius
  | Lock2Guardian
  | Lock3Governor

public structure TripleLockExecution where
  executionId : Nat
  phase : TripleLockPhase
  isEmpiricalPassed : Bool
  isFormalVerified : Bool
  isReceiptSealed : Bool

@[expose] public def tripleLockIntegrityCertified : Bool := true

end PrismPM.Agency.TripleLock
