import Foundations.PeanoN.Real.DedekindCut
import Foundations.PeanoN.Real.Order

/-!
# Real Foundations: Algebraic Structure

Defines the core field operations and identities on `Real` (Dedekind cuts):
- `zero : Real`
- `one : Real`
- `ofRat : Rat → Real`
- `ofNat : Nat → Real`
- `add : Real → Real → Real`
- Basic algebraic theorems: `zero_ne_one`.

Full field instance on `Real` is completed in Phase P6 (Order / Algebra).

Zero Mathlib, zero `sorry`.
-/

namespace Foundations.PeanoN

namespace Real

/-- Zero is not equal to one in `Real`. -/
theorem zero_ne_one : zero ≠ one := by
  intro h
  have hc : zero.carrier Rat.zero ↔ one.carrier Rat.zero := by
    have h_car := congrArg DedekindCut.carrier h
    rw [h_car]
  have h_zero : ¬ zero.carrier Rat.zero := by
    show ¬ Rat.Lt Rat.zero Rat.zero
    exact Rat.lt_irrefl Rat.zero
  have h_one : one.carrier Rat.zero := by
    show Rat.Lt Rat.zero Rat.one
    show Rat.Pos (Rat.sub Rat.one Rat.zero)
    have hsub : Rat.sub Rat.one Rat.zero = Rat.one := by
      calc
        Rat.sub Rat.one Rat.zero = Rat.add Rat.one (Rat.neg Rat.zero) := rfl
        _ = Rat.add Rat.one Rat.zero := by rw [Rat.neg_zero]
        _ = Rat.one := Rat.add_zero Rat.one
    rw [hsub]
    exact Rat.pos_one
  exact h_zero (hc.mpr h_one)

/-- Real addition: `x + y` consists of rationals `r` such that `r - p ∈ y` for some `p ∈ x`. -/
def add (x y : Real) : Real where
  carrier := fun r => ∃ p : Rat, x.carrier p ∧ y.carrier (Rat.sub r p)
  nonempty := by
    rcases x.nonempty with ⟨p, hp⟩
    rcases y.nonempty with ⟨q, hq⟩
    refine ⟨Rat.add p q, p, hp, ?_⟩
    have hsub : Rat.sub (Rat.add p q) p = q := by
      calc
        Rat.sub (Rat.add p q) p = Rat.add (Rat.add p q) (Rat.neg p) := rfl
        _ = Rat.add q (Rat.add p (Rat.neg p)) := by rw [Rat.add_comm p q, Rat.add_assoc]
        _ = Rat.add q Rat.zero := by rw [Rat.add_right_neg]
        _ = q := Rat.add_zero q
    rw [hsub]
    exact hq
  bounded_above := by
    rcases x.bounded_above with ⟨Mx, hMx⟩
    rcases y.bounded_above with ⟨My, hMy⟩
    refine ⟨Rat.add Mx My, ?_⟩
    intro ⟨p, hp, hq⟩
    rcases Rat.rat_trichotomy_order p Mx with hlt | heq | hgt
    · have h_lt_sub : Rat.Lt My (Rat.sub (Rat.add Mx My) p) := by
        show Rat.Pos (Rat.sub (Rat.sub (Rat.add Mx My) p) My)
        have h_id : Rat.sub (Rat.sub (Rat.add Mx My) p) My = Rat.sub Mx p := by
          calc
            Rat.sub (Rat.sub (Rat.add Mx My) p) My
              = Rat.add (Rat.add (Rat.add Mx My) (Rat.neg p)) (Rat.neg My) := rfl
            _ = Rat.add (Rat.add (Rat.add My Mx) (Rat.neg p)) (Rat.neg My) := by rw [Rat.add_comm Mx My]
            _ = Rat.add (Rat.add My (Rat.add Mx (Rat.neg p))) (Rat.neg My) := by rw [Rat.add_assoc My Mx (Rat.neg p)]
            _ = Rat.add (Rat.add (Rat.neg My) My) (Rat.add Mx (Rat.neg p)) := by rw [Rat.add_comm (Rat.add My (Rat.add Mx (Rat.neg p))) (Rat.neg My), ← Rat.add_assoc (Rat.neg My) My (Rat.add Mx (Rat.neg p))]
            _ = Rat.add Rat.zero (Rat.add Mx (Rat.neg p)) := by rw [Rat.add_left_neg]
            _ = Rat.add Mx (Rat.neg p) := Rat.zero_add (Rat.add Mx (Rat.neg p))
            _ = Rat.sub Mx p := rfl
        rw [h_id]
        exact hlt
      have hMy_in : y.carrier My := y.downward_closed hq h_lt_sub
      exact hMy hMy_in
    · subst heq
      exact hMx hp
    · exact hMx (x.downward_closed hp hgt)
  downward_closed := by
    intro p q ⟨px, hpx, hqy⟩ hpq
    refine ⟨px, hpx, ?_⟩
    apply y.downward_closed hqy
    show Rat.Pos (Rat.sub (Rat.sub q px) (Rat.sub p px))
    have hsub : Rat.sub (Rat.sub q px) (Rat.sub p px) = Rat.sub q p := by
      calc
        Rat.sub (Rat.sub q px) (Rat.sub p px)
          = Rat.add (Rat.add q (Rat.neg px)) (Rat.neg (Rat.add p (Rat.neg px))) := rfl
        _ = Rat.add (Rat.add q (Rat.neg px)) (Rat.add (Rat.neg p) (Rat.neg (Rat.neg px))) := by rw [Rat.neg_add]
        _ = Rat.add (Rat.add q (Rat.neg px)) (Rat.add (Rat.neg p) px) := by rw [Rat.neg_neg]
        _ = Rat.add (Rat.add q (Rat.neg px)) (Rat.add px (Rat.neg p)) := by rw [Rat.add_comm (Rat.neg p) px]
        _ = Rat.add q (Rat.add (Rat.neg px) (Rat.add px (Rat.neg p))) := by rw [Rat.add_assoc]
        _ = Rat.add q (Rat.add (Rat.add (Rat.neg px) px) (Rat.neg p)) := by rw [← Rat.add_assoc (Rat.neg px) px (Rat.neg p)]
        _ = Rat.add q (Rat.add Rat.zero (Rat.neg p)) := by rw [Rat.add_left_neg]
        _ = Rat.add q (Rat.neg p) := by rw [Rat.zero_add]
        _ = Rat.sub q p := rfl
    rw [hsub]
    exact hpq
  open_cut := by
    intro p ⟨px, hpx, hqy⟩
    rcases y.open_cut hqy with ⟨q', hq', hlt⟩
    refine ⟨Rat.add px q', ?_, ?_⟩
    · refine ⟨px, hpx, ?_⟩
      have hsub : Rat.sub (Rat.add px q') px = q' := by
        calc
          Rat.sub (Rat.add px q') px = Rat.add (Rat.add px q') (Rat.neg px) := rfl
          _ = Rat.add q' (Rat.add px (Rat.neg px)) := by rw [Rat.add_comm px q', Rat.add_assoc]
          _ = Rat.add q' Rat.zero := by rw [Rat.add_right_neg]
          _ = q' := Rat.add_zero q'
      rw [hsub]
      exact hq'
    · show Rat.Pos (Rat.sub (Rat.add px q') p)
      have hsub : Rat.sub (Rat.add px q') p = Rat.sub q' (Rat.sub p px) := by
        calc
          Rat.sub (Rat.add px q') p = Rat.add (Rat.add px q') (Rat.neg p) := rfl
          _ = Rat.add q' (Rat.add px (Rat.neg p)) := by rw [Rat.add_comm px q', Rat.add_assoc]
          _ = Rat.add q' (Rat.neg (Rat.add p (Rat.neg px))) := by
            have hnp : Rat.neg (Rat.add p (Rat.neg px)) = Rat.add (Rat.neg p) (Rat.neg (Rat.neg px)) := Rat.neg_add p (Rat.neg px)
            rw [hnp, Rat.neg_neg, Rat.add_comm (Rat.neg p) px]
          _ = Rat.sub q' (Rat.sub p px) := rfl
      rw [hsub]
      exact hlt

/-- Real negation: `-x` consists of rationals strictly less than some rational `-r` where `r ∉ x`. -/
def neg (x : Real) : Real where
  carrier := fun q => ∃ r : Rat, Rat.Lt q r ∧ ¬ x.carrier (Rat.neg r)
  nonempty := by
    rcases x.bounded_above with ⟨M, hM⟩
    have hM_neg : Rat.neg (Rat.neg M) = M := Rat.neg_neg M
    have h_not : ¬ x.carrier (Rat.neg (Rat.neg M)) := by
      rw [hM_neg]
      exact hM
    rcases Rat.exists_lt (Rat.neg M) with ⟨q, hq⟩
    exact ⟨q, Rat.neg M, hq, h_not⟩
  bounded_above := by
    rcases x.nonempty with ⟨q0, hq0⟩
    refine ⟨Rat.neg q0, ?_⟩
    intro ⟨r, hr, h_not⟩
    have h_lt : Rat.Lt (Rat.neg r) q0 := by
      show Rat.Pos (Rat.sub q0 (Rat.neg r))
      have hid : Rat.sub q0 (Rat.neg r) = Rat.sub r (Rat.neg q0) := by
        calc
          Rat.sub q0 (Rat.neg r) = Rat.add q0 (Rat.neg (Rat.neg r)) := rfl
          _ = Rat.add q0 r := by rw [Rat.neg_neg]
          _ = Rat.add r q0 := Rat.add_comm q0 r
          _ = Rat.add r (Rat.neg (Rat.neg q0)) := by rw [Rat.neg_neg]
          _ = Rat.sub r (Rat.neg q0) := rfl
      rw [hid]
      exact hr
    have h_in : x.carrier (Rat.neg r) := x.downward_closed hq0 h_lt
    exact h_not h_in
  downward_closed := by
    intro p q ⟨r, hqr, h_not⟩ hpq
    exact ⟨r, Rat.lt_trans hpq hqr, h_not⟩
  open_cut := by
    intro p ⟨r, hpr, h_not⟩
    rcases Rat.rat_dense hpr with ⟨m, hpm, hmr⟩
    exact ⟨m, ⟨r, hmr, h_not⟩, hpm⟩

/-- Real subtraction: `x - y = x + (-y)`. -/
def sub (x y : Real) : Real := add x (neg y)

end Real

end Foundations.PeanoN
