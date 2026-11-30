module
public import Init
public import PostTrauma.Core
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace PostTrauma.Telemetry

@[expose] public def coverageOk (coverage : Nat) : Bool := (Nat.ble (70) (coverage))

@[expose] public def consentFresh (age : Nat) (tau : Nat) : Bool := (Nat.blt (age) (tau))

@[expose] public def capacityAggregate (n : Nat) (e : Nat) : Nat := (if (Nat.blt (n) (4)) then 0 else e)

@[expose] public def missingDataCapacity (coverage : Nat) (e : Nat) : Nat := (if coverageOk (coverage) then e else 0)

public theorem small_sample_forces_zero : (capacityAggregate (3) (900000) = 0) := by
  rfl

public theorem four_cards_preserve_value : (capacityAggregate (4) (900000) = 900000) := by
  rfl

public theorem coverage_below_threshold_forces_zero : (missingDataCapacity (69) (900000) = 0) := by
  rfl

public theorem coverage_at_threshold_preserves_value : (missingDataCapacity (70) (900000) = 900000) := by
  rfl

public theorem fresh_consent_accepted : (consentFresh (89) (90) = true) := by
  rfl

public theorem stale_consent_rejected : (consentFresh (90) (90) = false) := by
  rfl

end PostTrauma.Telemetry
