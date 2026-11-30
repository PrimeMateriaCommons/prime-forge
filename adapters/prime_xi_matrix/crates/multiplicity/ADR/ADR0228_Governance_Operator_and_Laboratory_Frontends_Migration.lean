module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.ADR0228_Governance_Operator_and_Laboratory_Frontends_Migration

public inductive ADR0228Status where
  | Accepted
  | Verified

public structure ADR0228Record where
  adrId : Nat
  isValid : Bool

@[expose] public def adr0228MigrationCertified : Bool := true

end PrismPM.ADR.ADR0228_Governance_Operator_and_Laboratory_Frontends_Migration
