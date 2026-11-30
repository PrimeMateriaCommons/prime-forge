/-
  # Ethical Guardrails and Fail-Closed Throttle (ADR-0172 M8)

  System invariants from *Practical Recipes for Rhythm, Scheduling, and Haptic Systems* §5:
  an **energy ceiling** `E[x] ≤ E_max` and a **fairness floor** `F[σ] ≥ F_min`, enforced by a
  fail-closed dispatch throttle. A dispatch is committed only when it keeps *both* invariants;
  otherwise the scheduler is left byte-for-byte unchanged (no partial state mutation).

  This module proves the monotone bounds-preservation lemmas required by the M8 Binding Gate and
  the safety invariant for *any* finite dispatch sequence: starting well-formed, no sequence of
  dispatches can breach `E_max` or drop below `F_min`.

  All arithmetic is in exact integers; no floating point is used.
-/
import Multiplicity.MOCRecipes

namespace Multiplicity

/-- Scheduler state: accumulated energy `E[x]` and remaining fairness `F[σ]`. -/
structure Sched where
  /-- Consumed energy `E[x]`. -/
  energy : Int
  /-- Remaining fairness `F[σ]`. -/
  fairness : Int
deriving DecidableEq, Repr

/-- The system invariant: the energy ceiling and fairness floor both hold. -/
def wellFormed (e_max f_min : Int) (s : Sched) : Prop :=
  s.energy ≤ e_max ∧ f_min ≤ s.fairness

/-- Fail-closed dispatch. The event is committed (energy `+cost`, fairness `−d`) only when
`energy + cost ≤ e_max` **and** `f_min ≤ fairness − d`; otherwise the scheduler is returned
unchanged. -/
def dispatch (e_max f_min cost d : Int) (s : Sched) : Sched :=
  if s.energy + cost ≤ e_max ∧ f_min ≤ s.fairness - d then
    { energy := s.energy + cost, fairness := s.fairness - d }
  else
    s

/-- A finite dispatch sequence: fold `dispatch` over the tagged commands `(cost, d)`. -/
def run (e_max f_min : Int) (cmds : List (Int × Int)) (s : Sched) : Sched :=
  cmds.foldl (fun s c => dispatch e_max f_min c.1 c.2 s) s

/-- **Monotone bounds preservation (energy).** A well-formed energy stays at or below the ceiling
under any dispatch. -/
theorem dispatch_preserves_energy (e_max f_min cost d : Int) (s : Sched)
    (hs : s.energy ≤ e_max) : (dispatch e_max f_min cost d s).energy ≤ e_max := by
  unfold dispatch
  by_cases h : s.energy + cost ≤ e_max ∧ f_min ≤ s.fairness - d
  · rw [ite_eq_left h]; exact h.1
  · rw [ite_eq_right h]; exact hs

/-- **Monotone bounds preservation (fairness).** A well-formed fairness stays at or above the floor
under any dispatch. -/
theorem dispatch_preserves_fairness (e_max f_min cost d : Int) (s : Sched)
    (hs : f_min ≤ s.fairness) : f_min ≤ (dispatch e_max f_min cost d s).fairness := by
  unfold dispatch
  by_cases h : s.energy + cost ≤ e_max ∧ f_min ≤ s.fairness - d
  · rw [ite_eq_left h]; exact h.2
  · rw [ite_eq_right h]; exact hs

/-- `dispatch` preserves the full well-formedness invariant. -/
theorem dispatch_preserves_wellFormed (e_max f_min cost d : Int) (s : Sched)
    (hs : wellFormed e_max f_min s) : wellFormed e_max f_min (dispatch e_max f_min cost d s) :=
  ⟨dispatch_preserves_energy e_max f_min cost d s hs.1,
   dispatch_preserves_fairness e_max f_min cost d s hs.2⟩

/-- **Fail-closed (energy).** A dispatch that would breach `E_max` is rejected, leaving the
scheduler unchanged. -/
theorem dispatch_rejected_on_energy_breach (e_max f_min cost d : Int) (s : Sched)
    (h : e_max < s.energy + cost) : dispatch e_max f_min cost d s = s := by
  unfold dispatch
  have hc : ¬ (s.energy + cost ≤ e_max ∧ f_min ≤ s.fairness - d) := by
    intro hh; omega
  rw [ite_eq_right hc]

/-- **Fail-closed (fairness).** A dispatch that would drop below `F_min` is rejected, leaving the
scheduler unchanged. -/
theorem dispatch_rejected_on_fairness_breach (e_max f_min cost d : Int) (s : Sched)
    (h : s.fairness - d < f_min) : dispatch e_max f_min cost d s = s := by
  unfold dispatch
  have hc : ¬ (s.energy + cost ≤ e_max ∧ f_min ≤ s.fairness - d) := by
    intro hh; omega
  rw [ite_eq_right hc]

/-- Energy is nondecreasing under dispatch when the cost is nonnegative. -/
theorem dispatch_energy_nondecreasing (e_max f_min cost d : Int) (s : Sched) (hc : 0 ≤ cost) :
    s.energy ≤ (dispatch e_max f_min cost d s).energy := by
  unfold dispatch
  by_cases h : s.energy + cost ≤ e_max ∧ f_min ≤ s.fairness - d
  · rw [ite_eq_left h]; dsimp; omega
  · rw [ite_eq_right h]; omega

/-- Fairness is nonincreasing under dispatch when the decrement is nonnegative. -/
theorem dispatch_fairness_nonincreasing (e_max f_min cost d : Int) (s : Sched) (hd : 0 ≤ d) :
    (dispatch e_max f_min cost d s).fairness ≤ s.fairness := by
  unfold dispatch
  by_cases h : s.energy + cost ≤ e_max ∧ f_min ≤ s.fairness - d
  · rw [ite_eq_left h]; dsimp; omega
  · rw [ite_eq_right h]; omega

/-- **No dispatch sequence can breach the invariants.** Starting from a well-formed scheduler, any
finite sequence of dispatches remains well-formed: `E[x] ≤ E_max` and `F[σ] ≥ F_min` hold
throughout. -/
theorem run_preserves_wellFormed (e_max f_min : Int) (cmds : List (Int × Int)) (s : Sched)
    (hs : wellFormed e_max f_min s) : wellFormed e_max f_min (run e_max f_min cmds s) := by
  induction cmds generalizing s with
  | nil => exact hs
  | cons c cs ih =>
      exact ih (dispatch e_max f_min c.1 c.2 s)
        (dispatch_preserves_wellFormed e_max f_min c.1 c.2 s hs)

/-- Corollary: the energy ceiling holds for the whole run. -/
theorem run_energy_le_max (e_max f_min : Int) (cmds : List (Int × Int)) (s : Sched)
    (hs : wellFormed e_max f_min s) : (run e_max f_min cmds s).energy ≤ e_max :=
  (run_preserves_wellFormed e_max f_min cmds s hs).1

/-- Corollary: the fairness floor holds for the whole run. -/
theorem run_fairness_ge_min (e_max f_min : Int) (cmds : List (Int × Int)) (s : Sched)
    (hs : wellFormed e_max f_min s) : f_min ≤ (run e_max f_min cmds s).fairness :=
  (run_preserves_wellFormed e_max f_min cmds s hs).2

end Multiplicity
