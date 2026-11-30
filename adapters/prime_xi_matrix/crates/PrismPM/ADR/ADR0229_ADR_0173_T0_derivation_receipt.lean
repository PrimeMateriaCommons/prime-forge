module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.ADR0229_ADR_0173_T0_derivation_receipt

public inductive ADR0229_ADR_0173_T0_derivation_receiptStatus where
  | Accepted
  | Verified

public structure ADR0229_ADR_0173_T0_derivation_receiptRecord where
  adrId : Nat
  isValid : Bool

@[expose] public def adr0229_adr_0173_t0_derivation_receiptCertified : Bool := true

end PrismPM.ADR.ADR0229_ADR_0173_T0_derivation_receipt
