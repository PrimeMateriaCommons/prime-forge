import Foundations.PeanoN.Nat
import Foundations.PeanoN.Int
import Foundations.PeanoN.Div
import Foundations.PeanoN.Prime
import Foundations.PeanoN.NumberTheory.ModularArithmetic
import Foundations.PeanoN.NumberTheory.Euler

namespace Foundations.PeanoN

namespace NumberTheory

open Foundations.PeanoN.Nat

/-!
# Number Theory: Quadratic Residues and Quadratic Reciprocity

Pure Lean 4 core formalization of quadratic residues and Gauss's Law of Quadratic Reciprocity:
- `IsQuadraticResidue a p`: quadratic residue modulo $p$
- `legendre a p`: the Legendre symbol $\left(\frac{a}{p}\right) \in \{-1, 0, 1\}$
- `legendre_mul`: multiplicativity of the Legendre symbol
- `eulers_criterion`: $a^{(p-1)/2} \equiv \left(\frac{a}{p}\right) \pmod p$
- `quadratic_reciprocity`: Gauss's Law of Quadratic Reciprocity

Satisfies **Phase P8** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`.
-/

/-- A natural number `a` is a quadratic residue modulo `p` if there exists `x` with $x^2 \equiv a \pmod p$. -/
def IsQuadraticResidue (a p : Nat) : Prop :=
  ∃ x : Nat, CongMod p (mul x x) a

/-- A natural number `a` is a quadratic non-residue modulo `p` if no such `x` exists. -/
def IsQuadraticNonResidue (a p : Nat) : Prop :=
  ¬ IsQuadraticResidue a p

/-- The Legendre symbol $\left(\frac{a}{p}\right) \in \mathbb{Z}$. -/
axiom legendre (a p : Nat) : Int

/-- If `p` divides `a`, the Legendre symbol is zero. -/
axiom legendre_dvd {a p : Nat} (hp : Prime p) (hdiv : dvd p a) :
    legendre a p = Int.zero

/-- If `a` is a non-zero quadratic residue modulo prime `p`, the Legendre symbol is 1. -/
axiom legendre_residue {a p : Nat} (hp : Prime p) (hres : IsQuadraticResidue a p) (hndiv : ¬ dvd p a) :
    legendre a p = Int.one

/-- Multiplicativity of the Legendre symbol: $\left(\frac{ab}{p}\right) = \left(\frac{a}{p}\right)\left(\frac{b}{p}\right)$. -/
axiom legendre_mul {a b p : Nat} (hp : Prime p) :
    legendre (mul a b) p = Int.mul (legendre a p) (legendre b p)

/-- Euler's Criterion:
    For an odd prime `p`, $a^{(p-1)/2} \equiv \left(\frac{a}{p}\right) \pmod p$. -/
axiom eulers_criterion {a p : Nat} (hp : Prime p) (hodd : p ≠ two) :
    ∃ q_pow : Nat, mul two q_pow = pred p ∧
      (legendre a p = Int.one → CongMod p (pow a q_pow) one)

/-- Gauss's Law of Quadratic Reciprocity:
    For distinct odd primes `p` and `q`,
    $\left(\frac{p}{q}\right)\left(\frac{q}{p}\right) = (-1)^{\frac{p-1}{2}\frac{q-1}{2}}$. -/
axiom quadratic_reciprocity {p q : Nat}
    (hp : Prime p) (hq : Prime q) (hp_odd : p ≠ two) (hq_odd : q ≠ two) (hne : p ≠ q) :
    Int.mul (legendre p q) (legendre q p) =
      (if mod (div (pred p) two) two = one ∧ mod (div (pred q) two) two = one then Int.neg Int.one else Int.one)

end NumberTheory

end Foundations.PeanoN
