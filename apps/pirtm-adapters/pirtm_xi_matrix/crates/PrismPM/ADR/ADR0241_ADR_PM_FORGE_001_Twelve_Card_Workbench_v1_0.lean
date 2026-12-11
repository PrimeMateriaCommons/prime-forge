module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.ADR0241_ADR_PM_FORGE_001_Twelve_Card_Workbench_v1_0

public inductive ADR0241_ADR_PM_FORGE_001_Twelve_Card_Workbench_v1_0Status where
  | Accepted
  | Verified

public structure ADR0241_ADR_PM_FORGE_001_Twelve_Card_Workbench_v1_0Record where
  adrId : Nat
  isValid : Bool

@[expose] public def adr0241_adr_pm_forge_001_twelve_card_workbench_v1_0Certified : Bool := true

end PrismPM.ADR.ADR0241_ADR_PM_FORGE_001_Twelve_Card_Workbench_v1_0
