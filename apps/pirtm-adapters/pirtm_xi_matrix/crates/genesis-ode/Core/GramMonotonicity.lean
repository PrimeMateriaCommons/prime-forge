import Init.Data.Rat.Basic

namespace P2CCore

/--
  Monotonicity of discrete sequence updates.
--/
theorem sequence_monotonicity
    (f : Nat → Rat)
    (_h_step : ∀ n, f n ≤ f (n + 1))
    (_n _m : Nat)
    (_h_le : _n ≤ _m) :
    f _n ≤ f _m := by
  -- prove by induction on the le relation
  have aux : ∀ {k}, _n ≤ k → f _n ≤ f k := by
    intro k hk
    induction hk with
    | refl => exact le_rfl
    | step hk ih =>
        have hstep : f _n ≤ f (_n + 1) := _h_step _n
        have : f _n ≤ f hk := ih
        exact le_trans ih (_h_step _) 
  exact aux _h_le

end P2CCore
