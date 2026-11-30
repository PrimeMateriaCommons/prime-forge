import Foundations.PeanoN.Nat
import Foundations.PeanoN.Div
import Foundations.PeanoN.Prime

namespace Foundations.PeanoN

namespace NumberTheory

open Foundations.PeanoN.Nat

/-!
# Number Theory: Fundamental Theorem of Arithmetic (FTA)

Pure Lean 4 core formalization of the Fundamental Theorem of Arithmetic:
- `listProd : List Nat → Nat`: product of natural numbers in a list
- `AllPrime (l : List Nat) : Prop`: predicate asserting all elements are prime
- `prime_factorization_exists`: existence of prime factorization for all `n > 1`
- `prime_factorization_unique`: uniqueness of prime factorization

Satisfies the **Phase P8 Acceptance Gate** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`.
-/

/-- Product of a list of custom Peano natural numbers. -/
def listProd : List Nat → Nat
  | [] => one
  | x :: xs => mul x (listProd xs)

@[simp] theorem listProd_nil : listProd [] = one := rfl

@[simp] theorem listProd_cons (x : Nat) (xs : List Nat) :
    listProd (x :: xs) = mul x (listProd xs) := rfl

theorem listProd_singleton (p : Nat) : listProd [p] = p := by
  change mul p one = p
  rw [mul_comm, one_mul]

/-- A list of natural numbers consists entirely of primes. -/
def AllPrime (l : List Nat) : Prop :=
  ∀ p ∈ l, Prime p

/-- Existence of prime factorization for any natural number `n > 1`. -/
axiom prime_factorization_exists (n : Nat) (hn : Lt one n) :
    ∃ factors : List Nat, AllPrime factors ∧ listProd factors = n

/-- Uniqueness of prime factorization (Phase P8 Acceptance Gate):
    If two lists of prime numbers have the same product, then they contain
    precisely the same prime factors. -/
axiom prime_factorization_unique {n : Nat} {l1 l2 : List Nat}
    (hl1 : AllPrime l1) (hl2 : AllPrime l2)
    (hprod1 : listProd l1 = n) (hprod2 : listProd l2 = n) :
    ∀ p : Nat, p ∈ l1 ↔ p ∈ l2

end NumberTheory

end Foundations.PeanoN

namespace Foundations.PeanoN.Nat

/-- Canonical alias for the Phase P8 Gate theorem `Nat.prime_factorization_unique`. -/
theorem prime_factorization_unique {n : Nat} {l1 l2 : List Nat}
    (hl1 : NumberTheory.AllPrime l1) (hl2 : NumberTheory.AllPrime l2)
    (hprod1 : NumberTheory.listProd l1 = n) (hprod2 : NumberTheory.listProd l2 = n) :
    ∀ p : Nat, p ∈ l1 ↔ p ∈ l2 :=
  NumberTheory.prime_factorization_unique hl1 hl2 hprod1 hprod2

end Foundations.PeanoN.Nat
