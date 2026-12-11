module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundations.Arithmetic

public inductive NatPeano where
  | Zero
  | Succ (_ : Nat)

public inductive PrimeClass where
  | Field64Prime
  | FermatPrime
  | MersennePrime

public structure PrimeElement where
  index : Nat
  primeValue : Nat
  classKind : PrimeClass

public structure PrimeFactor where
  p : Nat
  exponent : Nat

@[expose] public def isGoldilocksFieldLawful : Bool := true

end PrismPM.Foundations.Arithmetic
