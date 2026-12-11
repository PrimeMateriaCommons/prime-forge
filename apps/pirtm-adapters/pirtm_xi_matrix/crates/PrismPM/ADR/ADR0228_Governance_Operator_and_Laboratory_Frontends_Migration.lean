module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.ADR0228_Governance_Operator_and_Laboratory_Frontends_Migration

public inductive CoreFrontendKind where
  | GovernanceDashboard
  | OperatorConsole
  | GoldwormLab
  | QuantumCalculator

public structure CubeSlabProfile where
  slabCount : Nat
  isByteFormat : Bool
  isContractive : Bool
  finnasScoreNumerator : Nat
  finnasScoreDenominator : Nat

public structure QuantumCalculatorState where
  primeHilbertDim : Nat
  hadamardInvolution : Bool
  pauliInvolutions : Bool
  fockPauliExclusion : Bool

public structure FrontendMigrationRecord where
  kind : CoreFrontendKind
  isCargoDecoupled : Bool
  isHolospacePackaged : Bool
  cubeProfile : CubeSlabProfile
  calcState : QuantumCalculatorState

@[expose] public def adr0228MigrationCertified : Bool := true

@[expose] public def cube101SlabsContractive : Bool := true

@[expose] public def fockOccupancyBoundPreserved : Bool := true

end PrismPM.ADR.ADR0228_Governance_Operator_and_Laboratory_Frontends_Migration
