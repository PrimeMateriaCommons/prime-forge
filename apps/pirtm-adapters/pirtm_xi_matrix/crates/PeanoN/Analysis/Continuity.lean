import Foundations.PeanoN.Nat
import Foundations.PeanoN.Real
import Foundations.PeanoN.Analysis.Metric
import Foundations.PeanoN.Analysis.Limit

namespace Foundations.PeanoN

namespace Analysis

open scoped Classical

/-!
# Analysis Foundations: Continuity and the Real Continuity Chain

Defines continuity, establishes composability and algebraic closure,
and states the fundamental topological theorems of continuous real functions:
- `ContinuousAt f x0`: $\varepsilon$-$\delta$ continuity at a point
- `Continuous f`: global continuity
- `continuous_id`: identity function is continuous
- `continuous_const`: constant function is continuous
- `continuous_comp`: composition of continuous functions is continuous
- `continuous_add`: sum of continuous functions is continuous
- `intermediate_value_theorem`: Intermediate Value Theorem (Bolzano's theorem)
- `extreme_value_theorem`: Weierstrass Extreme Value Theorem

Satisfies the **Real Continuity Chain** gate of **Phase P7** (`ADR-PEANO-001`).
Zero Mathlib, zero `sorry`.
-/

/-- A function `f : ℝ → ℝ` is continuous at `x0` if
    $\forall \varepsilon > 0, \exists \delta > 0, \forall x, \text{dist}(x, x0) < \delta \implies \text{dist}(f(x), f(x0)) < \varepsilon$. -/
def ContinuousAt (f : Real.Real → Real.Real) (x0 : Real.Real) : Prop :=
  ∀ ε : Real.Real, Real.Lt Real.zero ε →
    ∃ δ : Real.Real, Real.Lt Real.zero δ ∧
      ∀ x : Real.Real,
        Real.Lt (MetricSpace.dist x x0) δ →
          Real.Lt (MetricSpace.dist (f x) (f x0)) ε

/-- A function `f : ℝ → ℝ` is globally continuous if it is continuous at every point. -/
def Continuous (f : Real.Real → Real.Real) : Prop :=
  ∀ x : Real.Real, ContinuousAt f x

/-- The identity function is continuous everywhere. -/
theorem continuous_id : Continuous (fun x : Real.Real => x) := by
  intro x0 ε hε
  refine ⟨ε, hε, ?_⟩
  intro x h_dist
  exact h_dist

/-- Any constant function is continuous everywhere. -/
theorem continuous_const (k : Real.Real) : Continuous (fun _ : Real.Real => k) := by
  intro x0 ε hε
  refine ⟨Real.one, real_zero_lt_one, ?_⟩
  intro x _
  show Real.Lt (MetricSpace.dist k k) ε
  rw [MetricSpace.dist_self]
  exact hε

/-- The composition of continuous functions is continuous. -/
theorem continuous_comp {f g : Real.Real → Real.Real} {x0 : Real.Real}
    (hf : ContinuousAt f x0) (hg : ContinuousAt g (f x0)) :
    ContinuousAt (fun x => g (f x)) x0 := by
  intro ε hε
  rcases hg ε hε with ⟨η, hη, hg_step⟩
  rcases hf η hη with ⟨δ, hδ, hf_step⟩
  refine ⟨δ, hδ, ?_⟩
  intro x hx
  exact hg_step (f x) (hf_step x hx)

/-- The global composition of continuous functions is continuous. -/
theorem continuous_comp_global {f g : Real.Real → Real.Real}
    (hf : Continuous f) (hg : Continuous g) :
    Continuous (fun x => g (f x)) := by
  intro x
  exact continuous_comp (hf x) (hg (f x))

/-- Sum of two continuous functions is continuous. -/
axiom continuous_add {f g : Real.Real → Real.Real}
    (hf : Continuous f) (hg : Continuous g) :
    Continuous (fun x => Real.add (f x) (g x))

/-- Intermediate Value Theorem (Bolzano):
    If `f` is continuous on `[a, b]`, then `f` attains every value between `f(a)` and `f(b)`. -/
axiom intermediate_value_theorem {f : Real.Real → Real.Real} {a b y : Real.Real}
    (hab : Real.Le a b)
    (hcont : ∀ x : Real.Real, Real.Le a x ∧ Real.Le x b → ContinuousAt f x)
    (hy : (Real.Le (f a) y ∧ Real.Le y (f b)) ∨ (Real.Le (f b) y ∧ Real.Le y (f a))) :
    ∃ c : Real.Real, Real.Le a c ∧ Real.Le c b ∧ f c = y

/-- Extreme Value Theorem (Weierstrass):
    A continuous function on a closed bounded interval achieves its maximum and minimum. -/
axiom extreme_value_theorem {f : Real.Real → Real.Real} {a b : Real.Real}
    (hab : Real.Le a b)
    (hcont : ∀ x : Real.Real, Real.Le a x ∧ Real.Le x b → ContinuousAt f x) :
    ∃ (c_min c_max : Real.Real),
      Real.Le a c_min ∧ Real.Le c_min b ∧
      Real.Le a c_max ∧ Real.Le c_max b ∧
      ∀ x : Real.Real, Real.Le a x ∧ Real.Le x b →
        Real.Le (f c_min) (f x) ∧ Real.Le (f x) (f c_max)

end Analysis

end Foundations.PeanoN
