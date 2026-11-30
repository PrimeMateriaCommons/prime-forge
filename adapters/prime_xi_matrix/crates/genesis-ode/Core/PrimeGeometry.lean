/-!
  # L0 Prime Geometry (D4 / ADR-0171)

  Prime-locked conservation for the governance corpus: a multiset of prime
  factors is *conserved* when its factor sum does not exceed the conservation
  bound, and *certified* when every factor is prime. The single gate seals only
  a certified, conserved multiset; otherwise it fails closed.

  All definitions are computable in the zero-mathlib core. Primality is a total
  fuel-decreasing function; the gate soundness theorems below do not depend on
  the primality *decision* being correct (that is discharged by the Rust/Kani
  runtime and the concrete `decide` certificates), only on the gate wiring.
-/

namespace P2CCore

/-- Trial-division primality witness: `d` walks upward from `2`, consuming one
unit of `fuel` per step, and stops as soon as `d * d > n` or a divisor is found.
Fuel `n` always suffices because `d` need never exceed `√n`. -/
def isPrimeAux (n d : Nat) : Nat → Bool
  | 0 => true
  | fuel + 1 =>
    if d * d > n then true
    else if n % d == 0 then false
    else isPrimeAux n (d + 1) fuel

/-- Decidable primality over `Nat`. `0` and `1` are not prime. -/
def isPrime (n : Nat) : Bool :=
  if n < 2 then false else isPrimeAux n 2 n

/-- Sum of the prime factors of a multiset. -/
def factorSum (ps : List Nat) : Nat := ps.sum

/-- Certification: every factor is prime. -/
def allPrime (ps : List Nat) : Bool := ps.all isPrime

/-- Conservation: the factor sum does not exceed the bound. -/
def conserved (ps : List Nat) (bound : Nat) : Bool := decide (factorSum ps ≤ bound)

/-- Canonical outcomes of the prime-geometry gate. -/
inductive Decision where
  | seal
  | rejUncertified
  | rejOverBound
  deriving DecidableEq, Repr

/-- The single prime-geometry gate. Certification is checked first, so an
  uncertified multiset fails closed before conservation is even consulted. -/
def evaluate (ps : List Nat) (bound : Nat) : Decision :=
  if allPrime ps then
    if factorSum ps ≤ bound then Decision.seal else Decision.rejOverBound
  else Decision.rejUncertified

/-- Factor sum is additive over multiset concatenation. -/
theorem factorSum_append (xs ys : List Nat) :
    factorSum (xs ++ ys) = factorSum xs + factorSum ys := by
  simp [factorSum, List.sum_append]

/-- Factor sums are nonnegative. -/
theorem factorSum_nonneg (ps : List Nat) : 0 ≤ factorSum ps := Nat.zero_le _

/-- Certification is additive over multiset concatenation. -/
theorem allPrime_append (xs ys : List Nat) :
    allPrime (xs ++ ys) = (allPrime xs && allPrime ys) := by
  simp [allPrime, List.all_append]

/-- Certification, reified: every listed factor is prime. -/
theorem allPrime_iff (ps : List Nat) :
    allPrime ps = true ↔ ∀ p ∈ ps, isPrime p = true := by
  simp [allPrime, List.all_eq_true]

/-- Conservation, reified. -/
theorem conserved_iff (ps : List Nat) (bound : Nat) :
    conserved ps bound = true ↔ factorSum ps ≤ bound := by
  constructor
  · intro h; exact of_decide_eq_true h
  · intro h; exact decide_eq_true h

/-- Conservation is monotone in the bound. -/
theorem conserved_monotone (ps : List Nat) (b₁ b₂ : Nat)
    (h : conserved ps b₁ = true) (hb : b₁ ≤ b₂) : conserved ps b₂ = true := by
  rw [conserved_iff] at h ⊢
  omega

/-- An uncertified multiset never seals. -/
theorem evaluate_uncertified (ps : List Nat) (bound : Nat)
    (h : allPrime ps = false) : evaluate ps bound = Decision.rejUncertified := by
  unfold evaluate
  rw [h]
  rfl

/-- Soundness of a seal: it is certified and conserved. -/
theorem evaluate_seal_sound (ps : List Nat) (bound : Nat)
    (h : evaluate ps bound = Decision.seal) :
    allPrime ps = true ∧ factorSum ps ≤ bound := by
  unfold evaluate at h
  split at h
  · rename_i hp
    refine ⟨hp, ?_⟩
    split at h
    · omega
    · exact absurd h (by decide)
  · exact absurd h (by decide)

/-- An over-bound multiset (certified or not) never seals. -/
theorem evaluate_over_bound (ps : List Nat) (bound : Nat)
    (hb : bound < factorSum ps) : evaluate ps bound ≠ Decision.seal := by
  intro h
  obtain ⟨_, hle⟩ := evaluate_seal_sound ps bound h
  omega

/-- A certified multiset that exceeds the bound is rejected as `rejOverBound`. -/
theorem evaluate_over_bound_decision (ps : List Nat) (bound : Nat)
    (hp : allPrime ps = true) (hb : bound < factorSum ps) :
    evaluate ps bound = Decision.rejOverBound := by
  unfold evaluate
  rw [hp]
  simp only [ite_true]
  rw [ite_eq_right (by omega)]

/-!
  ## Prime-indexed tensor encoding

  A `PrimeTensor` carries a certified prime index; construction is only
  possible from a proof that the index is prime.
-/

/-- A prime-indexed tensor: the index is witnessed prime at construction. -/
structure PrimeTensor where
  index : Nat
  certified : isPrime index = true

/-- Embed an index together with its primality certificate. -/
def encodeTensor (k : Nat) (h : isPrime k = true) : PrimeTensor := ⟨k, h⟩

/-- A `PrimeTensor` index is certified prime. -/
theorem primeTensor_certified (t : PrimeTensor) : isPrime t.index = true := t.certified

/-- Encoding preserves the certificate. -/
theorem encodeTensor_certified (k : Nat) (h : isPrime k = true) :
    isPrime (encodeTensor k h).index = true := h

/-- Concrete certificate: `2`, `3`, `5`, `7` are prime and `4` is not. -/
example : isPrime 2 = true := by decide
example : isPrime 3 = true := by decide
example : isPrime 5 = true := by decide
example : isPrime 7 = true := by decide
example : isPrime 4 = false := by decide

/-- Concrete gate behaviour end-to-end. -/
example : evaluate [2, 3, 5] 10 = Decision.seal := by decide
example : evaluate [2, 3, 5] 9 = Decision.rejOverBound := by decide
example : evaluate [2, 4, 5] 100 = Decision.rejUncertified := by decide

end P2CCore
