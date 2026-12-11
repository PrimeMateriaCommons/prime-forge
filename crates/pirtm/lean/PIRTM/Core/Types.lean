/-!
Core data model used by the PIRTM Lean verification package.
These declarations are a specification model, not generated Rust bindings.
-/

namespace PIRTM.Core

inductive SignedExp where
  | pos (n : Nat)
  | neg (n : Nat)
  deriving Repr, DecidableEq

structure PrimeGen where
  idTag : Nat
  prime : Nat
  exp : SignedExp
  deriving Repr, DecidableEq

inductive FixpointKind where
  | mu
  | nu
  deriving Repr, DecidableEq

inductive BinOpKind where
  | add
  | mul
  | pair
  deriving Repr, DecidableEq

structure LipschitzWitness where
  constant : Rat
  proofTag : String
  deriving Repr, DecidableEq

structure Witness where
  tag : String
  payload : String
  deriving Repr, DecidableEq

inductive PirtmExpr where
  | freeVar (name : String) (prime : Nat)
  | boundVar (index : Nat)
  | num (value : Rat)
  | scale (coefficient : Rat) (expr : PirtmExpr)
  | binaryOp (op : BinOpKind) (left : PirtmExpr) (right : PirtmExpr)
  | operatorWord (gens : List PrimeGen)
  | unroll (kind : FixpointKind) (steps : Nat) (seed : Rat) (lip : Rat)
      (body : PirtmExpr) (witness : Option LipschitzWitness)
  | tensorNode (operator : String) (prime : Nat) (subs : List PirtmExpr)
      (sups : List PirtmExpr) (body : PirtmExpr) (witness : Option Witness)
  deriving Repr

structure PrimeRegistry where
  nameToPrime : List (String × Nat)
  nextPrimeCandidate : Nat
  deriving Repr, DecidableEq

def emptyRegistry : PrimeRegistry :=
  { nameToPrime := [], nextPrimeCandidate := 19 }

end PIRTM.Core
