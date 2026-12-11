module
public import Init
public import PostTrauma.Core
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace PostTrauma.AI

public inductive Witness where
  | none
  | lean (_ : Nat)
  | kani (_ : Nat)
  | zkpcc (_ : Nat)
  | human (_ : Nat)

@[expose] public def witnessValid (w : Witness) : Bool := (match w with | Witness.none => false | Witness.lean _ => true | Witness.kani _ => true | Witness.zkpcc _ => true | Witness.human _ => true)

@[expose] public def submit (w : Witness) : Bool := witnessValid (w)

@[expose] public def jsrBreaker (rho : Nat) : Bool := (Nat.ble (950000) (rho))

@[expose] public def pauseAI (e : Nat) : Bool := (Nat.blt (e) (300000))

public theorem ai_action_requires_witness : (submit (Witness.none) = false) := by
  rfl

public theorem lean_witness_accepted : (submit (Witness.lean (1)) = true) := by
  rfl

public theorem kani_witness_accepted : (submit (Witness.kani (2)) = true) := by
  rfl

public theorem jsr_breaker_trips_at_threshold : (jsrBreaker (950000) = true) := by
  rfl

public theorem jsr_breaker_below_threshold : (jsrBreaker (949999) = false) := by
  rfl

public theorem low_capacity_pauses_ai : (pauseAI (299999) = true) := by
  rfl

public theorem capacity_floor_does_not_pause_ai : (pauseAI (300000) = false) := by
  rfl

end PostTrauma.AI
