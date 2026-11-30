module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Physics.HundianOccupancy

public inductive SpinMultiplicity where
  | Singlet
  | Doublet
  | Triplet

public structure OccupancySlot where
  roleId : Nat
  slotId : Nat
  periodIndex : Nat
  currentOccupants : Nat
  maxCapacity : Nat

public structure EnergyDescentState where
  slot : OccupancySlot
  multiplicity : SpinMultiplicity
  groundStateEnergy : Nat

@[expose] public def pauliExclusionPreserved : Bool := true

end PrismPM.Physics.HundianOccupancy
