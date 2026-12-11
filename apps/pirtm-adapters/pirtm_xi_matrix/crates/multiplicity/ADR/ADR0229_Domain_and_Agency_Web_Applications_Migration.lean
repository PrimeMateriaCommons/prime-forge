module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.ADR0229_Domain_and_Agency_Web_Applications_Migration

public inductive ADR0229Status where
  | Accepted
  | Verified

public structure ADR0229Record where
  adrId : Nat
  isValid : Bool

@[expose] public def adr0229AgencyCertified : Bool := true

end PrismPM.ADR.ADR0229_Domain_and_Agency_Web_Applications_Migration
