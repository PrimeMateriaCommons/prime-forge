module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.ADR0226_ADR_0173_Transposing_Core_Into_LexLean

public inductive ADR0226_ADR_0173_Transposing_Core_Into_LexLeanStatus where
  | Accepted
  | Verified

public structure ADR0226_ADR_0173_Transposing_Core_Into_LexLeanRecord where
  adrId : Nat
  isValid : Bool

@[expose] public def adr0226_adr_0173_transposing_core_into_lexleanCertified : Bool := true

end PrismPM.ADR.ADR0226_ADR_0173_Transposing_Core_Into_LexLean
