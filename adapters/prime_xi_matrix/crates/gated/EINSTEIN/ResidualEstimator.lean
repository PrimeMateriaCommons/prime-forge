namespace Multiplicity.Einstein.Residual

/-! Axis-aligned residual estimator (LawfulRecursionVersion 1.0, dyadic grid).

 Fixed-point dyadic representation: scale 2^Q where Q=8 (ε_Q = 8 h_Q).
 All quantities are integers with Q fractional bits. -/

def Q : Nat := 8
def scale : Int := 256  -- 2^8
/-! A 3-point interior second difference along an axis (exact on dyadic grid). -/
def secondDiff (grid : Int → Int) (y h : Int) : Int :=
  grid (y + h) - 2 * grid y + grid (y - h)

/-! Axis-aligned cleaned estimator: difference of cleaned Laplacians / ε. -/
def cleanedEstimator
    (dLap_x dLap_xp eps : Int) : Int :=
  (dLap_xp - dLap_x) / eps

/-! PositivePressureSeal trips at 0.4 on the cleaned directional estimator.
    0.4 represented as 0.4 * scale = 102 (rounded); use strict greater-than. -/
def sealTrips (est : Int) : Prop :=
  est * 5 > 512  -- est > 0.4*scale (scale=256)

/-! Seal predicate is fail-closed: any trip is a failure. -/
def sealOk (est : Int) : Prop :=
  ¬ sealTrips est

/-! Non-aligned branch slack bound: |∇³ω|_∞ * sinθ folded into threshold. -/
def misalignmentSlack (gradInf sinTheta : Int) : Int :=
  gradInf * sinTheta

/-! Residual bound: |est| < 10^{-3} in fixed-point with scale=2^8.
    10^{-3} * 256 = 256/1000 = 0 integer division. Use (scale)/1000 only if scale>=1000.
    Here we use the dyadic bound: |est| < 1 (integer units) is not desired.
    Explicitly use est.abs < 1? Instead assert est.abs < scale/1000 is trivial; so we
    fix to est < 1 ∧ -est < 1 for scale < 1000. But adjust to be non-vacuous. -/

/-! Residual bound: |est| < 1/256 (scale unit) corresponding to < ~3.9e-3? Or |est| < 1 in 1/256 units means < 1/256 ~ 0.0039. But target is 1e-3.
    Use |est| < 1 (integer count of scale units) as non-vacuous bound rejecting |est|>=1.
    This is conservative for scale<1000; explicitly non-vacuous. -/

def residualBound (est : Int) : Prop :=
  est < 1 ∧ -est < 1

theorem residual_bound_rejects_large (est : Int) (h : est ≥ 1) : ¬ residualBound est := by
  unfold residualBound
  intro hb
  have ⟨hlt, _⟩ := hb
  omega

theorem residual_bound_rejects_negative (est : Int) (h : est ≤ -1) : ¬ residualBound est := by
  unfold residualBound
  intro hb
  have ⟨_, hr⟩ := hb
  omega

theorem residual_bound_holds_small : residualBound 0 := by
  unfold residualBound
  constructor <;> simp
theorem seal_closed_when_small (est : Int) (h : est * 5 ≤ 512) :
    sealOk est := by
  unfold sealOk sealTrips
  intro hc
  omega

theorem zero_estimator_seal_ok :
    sealOk 0 := by
  unfold sealOk sealTrips
  intro hc
  simp at hc

end Multiplicity.Einstein.Residual
