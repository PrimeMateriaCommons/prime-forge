module
public import Init
public import PostTrauma.Core
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace PostTrauma.Gates

public inductive GateState where
  | accepted
  | rejected (_ : Nat)
  | paused (_ : Nat)

@[expose] public def evaluateGate (proof_present : Bool) (identity_valid : Bool) (capacity_fresh : Bool) (contractive : Bool) (consent_current : Bool) : GateState := (if (!proof_present) then GateState.rejected (1) else (if (!identity_valid) then GateState.rejected (2) else (if (!capacity_fresh) then GateState.rejected (3) else (if (!contractive) then GateState.rejected (4) else (if (!consent_current) then GateState.rejected (5) else GateState.accepted)))))

@[expose] public def killSwitchArmed : Bool := true

@[expose] public def disarmQuorum (signers : Nat) : Bool := (Nat.ble (2) (signers))

public theorem gate_accepts_complete_evidence : (evaluateGate (true) (true) (true) (true) (true) = GateState.accepted) := by
  rfl

public theorem gate_rejects_missing_proof : (evaluateGate (false) (true) (true) (true) (true) = GateState.rejected (1)) := by
  rfl

public theorem gate_rejects_bad_identity : (evaluateGate (true) (false) (true) (true) (true) = GateState.rejected (2)) := by
  rfl

public theorem gate_rejects_stale_capacity : (evaluateGate (true) (true) (false) (true) (true) = GateState.rejected (3)) := by
  rfl

public theorem gate_rejects_noncontractive : (evaluateGate (true) (true) (true) (false) (true) = GateState.rejected (4)) := by
  rfl

public theorem gate_rejects_missing_consent : (evaluateGate (true) (true) (true) (true) (false) = GateState.rejected (5)) := by
  rfl

public theorem kill_switch_armed_default : (killSwitchArmed = true) := by
  rfl

public theorem single_actor_cannot_disarm : (disarmQuorum (1) = false) := by
  rfl

public theorem two_of_three_can_disarm : (disarmQuorum (2) = true) := by
  rfl

end PostTrauma.Gates
