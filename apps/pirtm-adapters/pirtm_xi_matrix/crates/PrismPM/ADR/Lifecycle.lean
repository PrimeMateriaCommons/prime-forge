module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.Lifecycle

public inductive LifecycleState where
  | Proposed
  | Accepted
  | Deprecated
  | Superseded

public structure ADREntry where
  adrNumber : Nat
  status : LifecycleState
  isReceiptSealed : Bool
  hasConsequenceEntailment : Bool

public structure StateTransitionProof where
  fromState : LifecycleState
  toState : LifecycleState
  isValid : Bool

@[expose] public def acceptedStatusImmutable : Bool := true

end PrismPM.ADR.Lifecycle
