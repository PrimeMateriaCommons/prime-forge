module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Agency.GoldWorm

public inductive MCPToolMethod where
  | EvaluateCube
  | RouteSlab
  | StepArc3

public structure CubeTensorProfile where
  totalSlabs : Nat
  height : Nat
  width : Nat
  isDigestValid : Bool

public structure SlabActivation where
  slabIndex : Nat
  weightNumerator : Nat
  weightDenominator : Nat

@[expose] public def goldwormCubeVerified : Bool := true

end PrismPM.Agency.GoldWorm
