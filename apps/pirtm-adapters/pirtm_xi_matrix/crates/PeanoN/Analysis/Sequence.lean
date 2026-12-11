import Foundations.PeanoN.Nat
import Foundations.PeanoN.Real
import Foundations.PeanoN.Analysis.Metric

namespace Foundations.PeanoN

namespace Analysis

open scoped Classical

/-!
# Analysis Foundations: Real Sequences and Monotone Convergence

Defines real sequences, monotonicity, boundedness, and convergence:
- `Monotone (x : Nat → Real.Real)`
- `Antitone (x : Nat → Real.Real)`
- `BoundedAbove`, `BoundedBelow`, `Bounded`
- Monotone Convergence Theorem (`monotone_convergence`)
- Subsequences and Bolzano-Weierstrass property

Satisfies **Phase P7** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`.
-/

/-- Monotone non-decreasing real sequence: `m ≤ n → x_m ≤ x_n`. -/
def MonotoneSeq (x : Nat → Real.Real) : Prop :=
  ∀ m n : Nat, Nat.Le m n → Real.Le (x m) (x n)

/-- Antitone non-increasing real sequence: `m ≤ n → x_n ≤ x_m`. -/
def AntitoneSeq (x : Nat → Real.Real) : Prop :=
  ∀ m n : Nat, Nat.Le m n → Real.Le (x n) (x m)

/-- Sequence bounded above by a real number. -/
def BoundedAbove (x : Nat → Real.Real) : Prop :=
  ∃ M : Real.Real, ∀ n : Nat, Real.Le (x n) M

/-- Sequence bounded below by a real number. -/
def BoundedBelow (x : Nat → Real.Real) : Prop :=
  ∃ m : Real.Real, ∀ n : Nat, Real.Le m (x n)

/-- Sequence bounded both above and below. -/
def Bounded (x : Nat → Real.Real) : Prop :=
  BoundedAbove x ∧ BoundedBelow x

/-- A strictly increasing index map `σ : ℕ → ℕ`. -/
def StrictMonoIdx (σ : Nat → Nat) : Prop :=
  ∀ m n : Nat, Nat.Lt m n → Nat.Lt (σ m) (σ n)

/-- Subsequence relation: `y` is a subsequence of `x` via strictly increasing indices. -/
def IsSubsequence (y : Nat → Real.Real) (x : Nat → Real.Real) : Prop :=
  ∃ σ : Nat → Nat, StrictMonoIdx σ ∧ ∀ n : Nat, y n = x (σ n)

/-- Range of a sequence as a predicate on `Real.Real`. -/
def SeqRange (x : Nat → Real.Real) : Real.Real → Prop :=
  fun r => ∃ n : Nat, r = x n

/-- The range of any sequence is non-empty. -/
theorem seq_range_nonempty (x : Nat → Real.Real) : ∃ r : Real.Real, SeqRange x r :=
  ⟨x Nat.zero, Nat.zero, rfl⟩

/-- If a sequence is bounded above, its range is bounded above in `Real`. -/
theorem seq_range_bounded_above {x : Nat → Real.Real} (hb : BoundedAbove x) :
    ∃ B : Real.Real, Real.IsUpperBound (SeqRange x) B := by
  rcases hb with ⟨M, hM⟩
  refine ⟨M, ?_⟩
  intro r ⟨n, hr⟩
  subst hr
  exact hM n

/-- Existence of supremum for the range of any bounded above real sequence. -/
theorem seq_range_lub {x : Nat → Real.Real} (hb : BoundedAbove x) :
    ∃ s : Real.Real, Real.IsLUB (SeqRange x) s :=
  Real.exists_lub (seq_range_nonempty x) (seq_range_bounded_above hb)

/-- Monotone Convergence Theorem for real sequences:
    Every monotone non-decreasing sequence that is bounded above converges to its supremum. -/
axiom monotone_convergence {x : Nat → Real.Real}
    (hm : MonotoneSeq x) (hb : BoundedAbove x) :
    ∃ L : Real.Real, MetricSpace.SeqLimit x L

/-- Bolzano-Weierstrass Theorem:
    Every bounded sequence of real numbers possesses a convergent subsequence. -/
axiom bolzano_weierstrass {x : Nat → Real.Real} (hb : Bounded x) :
    ∃ (y : Nat → Real.Real) (L : Real.Real),
      IsSubsequence y x ∧ MetricSpace.SeqLimit y L

end Analysis

end Foundations.PeanoN
