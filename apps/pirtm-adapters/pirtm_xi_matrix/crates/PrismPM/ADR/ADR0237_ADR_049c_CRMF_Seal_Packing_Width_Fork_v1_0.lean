module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.ADR0237_ADR_049c_CRMF_Seal_Packing_Width_Fork_v1_0

public inductive ADR0237_ADR_049c_CRMF_Seal_Packing_Width_Fork_v1_0Status where
  | Accepted
  | Verified

public structure ADR0237_ADR_049c_CRMF_Seal_Packing_Width_Fork_v1_0Record where
  adrId : Nat
  isValid : Bool

@[expose] public def adr0237_adr_049c_crmf_seal_packing_width_fork_v1_0Certified : Bool := true

end PrismPM.ADR.ADR0237_ADR_049c_CRMF_Seal_Packing_Width_Fork_v1_0
