import Foundations.PeanoN.Div

namespace Foundations.PeanoN

namespace Nat

/-!
# PeanoN: Primes and Factorization Foundations

Continues the pure Lean 4 core reconstruction of natural numbers from Peano axioms
(ADR-PEANO-001 Phase P1). Zero Mathlib, zero sorry, zero undeclared axioms.

## Contents
- `succ_ne_self`: Successor is never equal to itself.
- `not_succ_le_self` and `not_lt_self`: Irreflexivity of strict order.
- `not_lt_zero`: Nothing is strictly less than zero.
- `Prime`: Definition of a prime natural number in `Foundations.PeanoN.Nat`.
- Basic properties of primes: `not_prime_zero`, `not_prime_one`, `prime_gt_one`.
- Concrete witness: `two_is_prime`.
- Composite predicate: `Composite`.
- Relationship between primality and non-compositeness.
-/

set_option autoImplicit false
set_option relaxedAutoImplicit false

/-- `succ n ≠ n` for all `n`. -/
theorem succ_ne_self (n : Nat) : succ n ≠ n := by
  induction n with
  | zero => exact (zero_ne_succ zero).symm
  | succ n ih =>
    intro h
    injection h with h'
    exact ih h'

/-- `succ n ≰ n` for all `n`. -/
theorem not_succ_le_self (n : Nat) : ¬ Le (succ n) n := by
  intro h
  have h_le : Le n (succ n) := le_succ_self n
  have h_eq : succ n = n := le_antisymm h h_le
  exact succ_ne_self n h_eq

/-- Strict order is irreflexive: `¬ (n < n)`. -/
theorem not_lt_self (n : Nat) : ¬ Lt n n := not_succ_le_self n

/-- Nothing is strictly less than zero: `¬ (n < 0)`. -/
theorem not_lt_zero (n : Nat) : ¬ Lt n zero := not_succ_le_zero n

/-- A natural number `p` is prime if `1 < p` and its only divisors are `1` and `p`. -/
def Prime (p : Nat) : Prop :=
  Lt one p ∧ (∀ d : Nat, dvd d p → d = one ∨ d = p)

/-- Any prime is strictly greater than one. -/
theorem prime_gt_one {p : Nat} (h : Prime p) : Lt one p :=
  h.1

/-- Zero is not prime. -/
theorem not_prime_zero : ¬ Prime zero := by
  intro h
  exact not_lt_zero one h.1

/-- One is not prime. -/
theorem not_prime_one : ¬ Prime one := by
  intro h
  exact not_lt_self one h.1

/-- Two is strictly greater than one. -/
theorem lt_one_two : Lt one two := by
  change Le (succ one) two
  exact le_refl two

/-- Two is prime: 2 > 1 and its only divisors are 1 and 2. -/
theorem two_is_prime : Prime two := by
  refine ⟨lt_one_two, ?_⟩
  intro d hd
  rcases hd with ⟨k, hk⟩
  cases d with
  | zero =>
    have hz : mul zero k = zero := zero_mul k
    rw [hz] at hk
    cases hk
  | succ d' =>
    cases d' with
    | zero =>
      -- d = one
      left
      rfl
    | succ d'' =>
      cases d'' with
      | zero =>
        -- d = two
        right
        rfl
      | succ d''' =>
        -- d has at least 3 successors: d = succ (succ (succ d'''))
        cases k with
        | zero =>
          have hz : mul (succ (succ (succ d'''))) zero = zero := rfl
          rw [hz] at hk
          cases hk
        | succ k' =>
          -- mul d (succ k') = add (mul d k') d
          -- d has 3 successors, so add (mul d k') d has 3 successors
          change succ (succ (succ (add (mul (succ (succ (succ d'''))) k') d'''))) = two at hk
          cases hk

/-- Composite natural number: `1 < n` and `n` has a non-trivial divisor. -/
def Composite (n : Nat) : Prop :=
  Lt one n ∧ ∃ d : Nat, dvd d n ∧ d ≠ one ∧ d ≠ n

/-- A number strictly greater than 1 is not composite if it is prime. -/
theorem not_composite_of_prime {p : Nat} (hp : Prime p) : ¬ Composite p := by
  intro hc
  rcases hc with ⟨_, d, hd, hd1, hdp⟩
  have hd_cases := hp.2 d hd
  cases hd_cases with
  | inl h1 => exact hd1 h1
  | inr hp2 => exact hdp hp2

end Nat

end Foundations.PeanoN
