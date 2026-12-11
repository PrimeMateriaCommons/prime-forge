module
public import Init
public import PostTrauma.Core
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace PostTrauma.Treasury

@[expose] public def dualSignature (amount : Nat) (signers : Nat) : Bool := (if (Nat.blt (2500) (amount)) then (Nat.ble (2) (signers)) else true)

@[expose] public def dignityOk (residual_risk : Nat) : Bool := (Nat.blt (residual_risk) (2))

@[expose] public def exitUnconditional : Bool := true

public theorem large_disbursement_requires_two_signatures : (dualSignature (2501) (1) = false) := by
  rfl

public theorem large_disbursement_two_signatures_ok : (dualSignature (2501) (2) = true) := by
  rfl

public theorem small_disbursement_single_signature_ok : (dualSignature (2500) (1) = true) := by
  rfl

public theorem high_dignity_risk_vetoed : (dignityOk (2) = false) := by
  rfl

public theorem medium_dignity_risk_allowed : (dignityOk (1) = true) := by
  rfl

public theorem exit_is_unconditional : (exitUnconditional = true) := by
  rfl

end PostTrauma.Treasury
