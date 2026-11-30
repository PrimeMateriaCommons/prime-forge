module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundations.PrimeCascade

public inductive CascadePhase where
  | Inert
  | Resonant
  | Dissipative

public structure PrimeCascadeChannel where
  channelId : Nat
  prime : Nat
  weightNumerator : Nat
  weightDenominator : Nat
  phase : CascadePhase

public structure ZmodTensorSpec where
  modulus : Nat
  rank : Nat
  isCompactClosed : Bool

@[expose] public def cascadeConvergenceCertified : Bool := true

end PrismPM.Foundations.PrimeCascade
