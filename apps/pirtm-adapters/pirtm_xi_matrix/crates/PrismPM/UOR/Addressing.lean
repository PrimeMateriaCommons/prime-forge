module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.UOR.Addressing

public inductive WireFormat where
  | Asn1
  | Gguf
  | Onnx
  | Cbor
  | Json
  | Sexp

public inductive LieGroupComposition where
  | E8
  | E7
  | E6
  | F4
  | G2

public structure SnapAddress where
  identifierIndex : Nat
  format : WireFormat
  composition : LieGroupComposition
  isDeterministic : Bool

@[expose] public def canonicalAddressingInvariantHolds : Bool := true

end PrismPM.UOR.Addressing
