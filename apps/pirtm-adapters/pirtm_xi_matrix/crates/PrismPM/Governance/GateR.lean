module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Governance.GateR

public inductive GateRPhase where
  | Propose
  | Simulate
  | DualAttest
  | Commit

public inductive InterlockState where
  | ArmedTokenFree
  | DisarmedDualSigned

public structure GateRProposal where
  proposalId : Nat
  phase : GateRPhase
  isLobianGuardLocked : Bool
  interlock : InterlockState

@[expose] public def verificationParametersImmutable : Bool := true

end PrismPM.Governance.GateR
