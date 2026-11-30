/-- PIRTM Core Type Definitions -/
/- Extracted from Rust source via Aeneas/Charon -/

namespace PIRTM.Core

/-- Signed exponent for prime generator words -/
inductive SignedExp
  | pos (n : ℕ)
  | neg (n : ℕ)

/- Prime generator element in the free-group operator word -/
structure PrimeGen where
  idTag : ℕ
  prime : ℕ
  exp   : SignedExp

/- Fixpoint binder kind: least fixpoint (μ) or greatest fixpoint (ν) -/
inductive FixpointKind
  | mu
  | nu

/- Binary operation kinds supported in the core algebraic tier -/
inductive BinOpKind
  | add
  | mul

/- Lipschitz contractivity witness associated with an Unroll node -/
structure LipschitzWitness where
  constant : ℚ
  proofTag : String

/- Generic proof witness attached to tensor nodes -/
structure Witness where
  tag     : String
  payload : String

/- The core PIRTM expression AST -/
inductive PirtmExpr
  | freeVar (name : String) (prime : ℕ)
  | boundVar (index : ℕ)
  | num (value : ℚ)
  | scale (coefficient : ℚ) (expr : PirtmExpr)
  | binaryOp (op : BinOpKind) (left : PirtmExpr) (right : PirtmExpr)
  | operatorWord (gens : List PrimeGen)
  | unroll (kind : FixpointKind) (steps : ℕ) (seed : ℚ) (lip : ℚ) (body : PirtmExpr) (witness : Option LipschitzWitness)
  | tensorNode (operator : String) (prime : ℕ) (subs : List PirtmExpr) (sups : List PirtmExpr) (body : PirtmExpr) (witness : Option Witness)

/- Dynamic first-occurrence prime registry -/
structure PrimeRegistry where
  nameToPrime : List (String × ℕ)
  nextPrimeCandidate : ℕ

def emptyRegistry : PrimeRegistry :=
  { nameToPrime := [], nextPrimeCandidate := 19 }

def isPrime (n : ℕ) : Bool :=
  if n < 2 then false else
  if n == 2 || n == 3 then true else
  if n % 2 == 0 || n % 3 == 0 then false else
    (List.range (Int.sqrt n + 1)).all fun i =>
      i ≥ 5 → (n % i ≠ 0) ∧ (n % (i + 2) ≠ 0)

def nextPrime (n : ℕ) : ℕ :=
  let rec loop (candidate : ℕ) : ℕ :=
    if isPrime candidate then candidate else loop (candidate + 1)
  loop (n + 1)

def resolve (reg : PrimeRegistry) (name : String) : PrimeRegistry × ℕ :=
  match reg.nameToPrime.find (fun p => p.1 = name) with
  | some ⟨prime, _⟩ => (reg, prime)
  | none =>
    let assigned := reg.nextPrimeCandidate
    let newNext := nextPrime assigned
    ({ nameToPrime := (name, assigned) :: reg.nameToPrime, nextPrimeCandidate := newNext }, assigned)

def entries (reg : PrimeRegistry) : List (String × ℕ) :=
  reg.nameToPrime.reverse

def len (reg : PrimeRegistry) : ℕ :=
  reg.nameToPrime.length

end PIRTM.Core