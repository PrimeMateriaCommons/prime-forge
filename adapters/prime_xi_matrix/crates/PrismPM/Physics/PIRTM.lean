module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Physics.PIRTM

public inductive StateSpaceFactor where
  | PrimeIndexedChannel
  | SpatiotemporalL2
  | InternalFiniteDimension

public structure ChannelOperatorBound where
  primeComponent : Nat
  lipschitzBoundNumerator : Nat
  lipschitzBoundDenominator : Nat
  isContractive : Bool

public structure BanachContractionCertificate where
  uniformBoundNumerator : Nat
  uniformBoundDenominator : Nat
  sigmaDecayExponent : Nat
  bltExtensionHolds : Bool

@[expose] public def sotProjectorCommutationHolds : Bool := true

end PrismPM.Physics.PIRTM
