/-- PIRTM Prime Registry Operations -/
/- Deterministic prime assignment and registry management -/

namespace PIRTM.Core

open PIRTM.Core.Types

/- Check if a number is prime (optimized) -/
def isPrime (n : ℕ) : Bool :=
  if n < 2 then false else
  if n == 2 || n == 3 then true else
  if n % 2 == 0 || n % 3 == 0 then false else
    (List.range (Int.sqrt n + 1)).all fun i =>
      i ≥ 5 → (n % i ≠ 0) ∧ (n % (i + 2) ≠ 0)

/- Find the next prime after n -/
def nextPrime (n : ℕ) : ℕ :=
  let rec loop (candidate : ℕ) : ℕ :=
    if isPrime candidate then candidate else loop (candidate + 1)
  loop (n + 1)

/- Resolve a variable name to its unique assigned prime -/
def resolve (reg : PrimeRegistry) (name : String) : PrimeRegistry × ℕ :=
  match reg.nameToPrime.find (fun p => p.1 = name) with
  | some ⟨prime, _⟩ => (reg, prime)
  | none =>
    let assigned := reg.nextPrimeCandidate
    let newNext := nextPrime assigned
    ({ nameToPrime := (name, assigned) :: reg.nameToPrime, nextPrimeCandidate := newNext }, assigned)

/- Look up the prime assigned to a name -/
def get (reg : PrimeRegistry) (name : String) : Option ℕ :=
  reg.nameToPrime.find (fun p => p.1 = name) |>.map (fun ⟨_, p⟩ => p)

/- Look up the name assigned to a prime -/
def nameOf (reg : PrimeRegistry) (prime : ℕ) : Option String :=
  reg.nameToPrime.find (fun p => p.2 = prime) |>.map (fun ⟨n, _⟩ => n)

/- Check if a name is already registered -/
def contains (reg : PrimeRegistry) (name : String) : Bool :=
  reg.nameToPrime.any (fun p => p.1 = name)

/- Return entries in order of resolution -/
def entries (reg : PrimeRegistry) : List (String × ℕ) :=
  reg.nameToPrime.reverse

end PIRTM.Core