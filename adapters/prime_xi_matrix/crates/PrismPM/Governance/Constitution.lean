module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Governance.Constitution

public inductive AdmissionVerdict where
  | Accept
  | Caveat
  | Block

public inductive ConstitutionalPrinciple where
  | LawL1
  | LawL2
  | LawL3
  | LawL4
  | LawL5
  | LawL6
  | LawL7
  | LawL8

public structure GovernanceRule where
  principle : ConstitutionalPrinciple
  isRedLine : Bool
  verdict : AdmissionVerdict

@[expose] public def constitutionFailsClosed : Bool := true

end PrismPM.Governance.Constitution
