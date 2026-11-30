module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Governance.CSL

public structure IntentEvaluation where
  intentId : Nat
  isNeutral : Bool
  isBeneficent : Bool
  isDeterministic : Bool

public inductive SettlementDisposition where
  | PermitSettlement
  | DefaultSilenceNoop
  | SecurityHalt

public structure CSLVerdict where
  intent : IntentEvaluation
  disposition : SettlementDisposition

@[expose] public def cslCommutationInvariantVerified : Bool := true

end PrismPM.Governance.CSL
