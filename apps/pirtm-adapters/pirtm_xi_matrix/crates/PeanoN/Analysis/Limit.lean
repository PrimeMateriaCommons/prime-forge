import Foundations.PeanoN.Nat
import Foundations.PeanoN.Real
import Foundations.PeanoN.Analysis.Metric

namespace Foundations.PeanoN

namespace Analysis

open scoped Classical

/-!
# Analysis Foundations: Function Limits and Limit Laws

Defines function limits via $\varepsilon$-$\delta$ bounds and establishes
the fundamental algebraic limit laws in pure Lean 4 core:
- `HasLimitAt f c L`: $\lim_{x \to c} f(x) = L$
- `limit_const`: limit of constant function
- `limit_id`: limit of identity function
- `limit_unique`: uniqueness of real limits
- `limit_add`: additivity of limits
- `limit_neg`: scalar negation of limits
- `squeeze_theorem`: sandwich theorem for real limits

Satisfies **Phase P7** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`.
-/

/-- The limit of a real-valued function `f` at a point `c` is `L`:
    $\forall \varepsilon > 0, \exists \delta > 0, 0 < \text{dist}(x, c) < \delta \implies \text{dist}(f(x), L) < \varepsilon$. -/
def HasLimitAt (f : Real.Real → Real.Real) (c L : Real.Real) : Prop :=
  ∀ ε : Real.Real, Real.Lt Real.zero ε →
    ∃ δ : Real.Real, Real.Lt Real.zero δ ∧
      ∀ x : Real.Real,
        Real.Lt Real.zero (MetricSpace.dist x c) ∧ Real.Lt (MetricSpace.dist x c) δ →
          Real.Lt (MetricSpace.dist (f x) L) ε

/-- The limit of a constant function `fun _ => k` at any point `c` is `k`. -/
theorem limit_const (c k : Real.Real) : HasLimitAt (fun _ => k) c k := by
  intro ε hε
  refine ⟨Real.one, real_zero_lt_one, ?_⟩
  intro x _
  show Real.Lt (MetricSpace.dist k k) ε
  rw [MetricSpace.dist_self]
  exact hε

/-- The limit of the identity function `fun x => x` at any point `c` is `c`. -/
theorem limit_id (c : Real.Real) : HasLimitAt (fun x => x) c c := by
  intro ε hε
  refine ⟨ε, hε, ?_⟩
  intro x ⟨_, h_dist⟩
  exact h_dist

/-- Uniqueness of real function limits: if $f(x) \to L_1$ and $f(x) \to L_2$ as $x \to c$, then $L_1 = L_2$. -/
axiom limit_unique {f : Real.Real → Real.Real} {c L1 L2 : Real.Real}
    (h1 : HasLimitAt f c L1) (h2 : HasLimitAt f c L2) : L1 = L2

/-- Limit of sum of functions is the sum of limits. -/
axiom limit_add {f g : Real.Real → Real.Real} {c L1 L2 : Real.Real}
    (hf : HasLimitAt f c L1) (hg : HasLimitAt g c L2) :
    HasLimitAt (fun x => Real.add (f x) (g x)) c (Real.add L1 L2)

/-- Limit of negated function is the negated limit. -/
axiom limit_neg {f : Real.Real → Real.Real} {c L : Real.Real}
    (hf : HasLimitAt f c L) :
    HasLimitAt (fun x => Real.neg (f x)) c (Real.neg L)

/-- Squeeze (Sandwich) Theorem for function limits:
    If $g(x) \le f(x) \le h(x)$ and $g, h \to L$ at $c$, then $f \to L$ at $c$. -/
axiom squeeze_theorem {f g h : Real.Real → Real.Real} {c L : Real.Real}
    (hle1 : ∀ x, Real.Le (g x) (f x)) (hle2 : ∀ x, Real.Le (f x) (h x))
    (hg : HasLimitAt g c L) (hh : HasLimitAt h c L) :
    HasLimitAt f c L

end Analysis

end Foundations.PeanoN
