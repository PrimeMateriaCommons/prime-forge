import PIRTM.Core.Types

namespace PIRTM.Core

def isPrime (n : Nat) : Bool :=
  if n < 2 then false
  else (List.range (n - 2)).all (fun offset => n % (offset + 2) != 0)

def nextPrime (start : Nat) : Option Nat :=
  (List.range 10000).find? (fun offset => isPrime (start + offset))

def resolve (reg : PrimeRegistry) (name : String) : Option (PrimeRegistry × Nat) :=
  match reg.nameToPrime.find? (fun entry => entry.1 == name) with
  | some (_, prime) => some (reg, prime)
  | none =>
      match nextPrime reg.nextPrimeCandidate with
      | some assigned =>
          some ({ nameToPrime := (name, assigned) :: reg.nameToPrime
                  nextPrimeCandidate := assigned + 1 }, assigned)
      | none => none

def get (reg : PrimeRegistry) (name : String) : Option Nat :=
  (reg.nameToPrime.find? (fun entry => entry.1 == name)).map Prod.snd

def nameOf (reg : PrimeRegistry) (prime : Nat) : Option String :=
  (reg.nameToPrime.find? (fun entry => entry.2 == prime)).map Prod.fst

def contains (reg : PrimeRegistry) (name : String) : Bool :=
  reg.nameToPrime.any (fun entry => entry.1 == name)

def entries (reg : PrimeRegistry) : List (String × Nat) :=
  reg.nameToPrime.reverse

def len (reg : PrimeRegistry) : Nat :=
  reg.nameToPrime.length

end PIRTM.Core
