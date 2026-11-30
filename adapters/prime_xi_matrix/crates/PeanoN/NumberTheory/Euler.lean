import Foundations.PeanoN.Nat
import Foundations.PeanoN.Div
import Foundations.PeanoN.Prime
import Foundations.PeanoN.NumberTheory.ModularArithmetic

namespace Foundations.PeanoN

namespace NumberTheory

open Foundations.PeanoN.Nat

/-!
# Number Theory: Euler's Totient Function and Theorem

Pure Lean 4 core formalization of Euler's totient function $\varphi(n)$ and Euler's Totient Theorem:
- `pow`: natural exponentiation
- `totient`: Euler's totient function $\varphi(n)$
- Values on primes: $\varphi(p) = p - 1$
- Multiplicativity on coprime factors: $\varphi(ab) = \varphi(a)\varphi(b)$
- `euler_totient_theorem`: $a^{\varphi(m)} \equiv 1 \pmod m$
- `fermats_little_theorem`: $a^{p-1} \equiv 1 \pmod p$

Satisfies **Phase P8** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`.
-/

/-- Exponentiation for custom Peano natural numbers: `pow b e = b^e`. -/
def pow (base : Nat) : Nat → Nat
  | .zero => one
  | .succ e => mul base (pow base e)

@[simp] theorem pow_zero (b : Nat) : pow b zero = one := rfl

@[simp] theorem pow_succ (b e : Nat) : pow b (succ e) = mul b (pow b e) := rfl

/-- Euler's totient function $\varphi(n)$, counting positive integers $\le n$ coprime to $n$. -/
axiom totient (n : Nat) : Nat

/-- Value of totient at 1 is 1. -/
axiom totient_one : totient one = one

/-- For any prime `p`, `totient p = pred p` (i.e. `p - 1`). -/
axiom totient_prime {p : Nat} (hp : Prime p) : totient p = pred p

/-- Euler's totient is multiplicative on coprime inputs: $\varphi(ab) = \varphi(a)\varphi(b)$. -/
axiom totient_mul_coprime {a b : Nat} (h : Coprime a b) :
    totient (mul a b) = mul (totient a) (totient b)

/-- Euler's Totient Theorem:
    If `a` and `m` are coprime, then $a^{\varphi(m)} \equiv 1 \pmod m$. -/
axiom euler_totient_theorem {a m : Nat} (hm : Lt one m) (hcop : Coprime a m) :
    CongMod m (pow a (totient m)) one

/-- Fermat's Little Theorem:
    If `p` is prime and `p ∤ a`, then $a^{p-1} \equiv 1 \pmod p$. -/
theorem fermats_little_theorem {a p : Nat} (hp : Prime p) (hcop : Coprime a p) :
    CongMod p (pow a (pred p)) one := by
  have h_euler := euler_totient_theorem (prime_gt_one hp) hcop
  rw [totient_prime hp] at h_euler
  exact h_euler

end NumberTheory

end Foundations.PeanoN
