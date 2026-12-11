module
public import Init
public import PostTrauma.Core
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace PostTrauma.Contraction

@[expose, reducible] public def Contractive (c : Nat) : Prop := (c <= 995000)

@[expose] public def contractiveCheck (c : Nat) : Bool := (Nat.ble (c) (995000))

public theorem contractive_check_sound (c : Nat) : ((contractiveCheck (c) = true) -> Contractive (c)) := by
  intros
  subst_vars
  try set_option linter.unusedSimpArgs false in simp only [Contractive, contractiveCheck, ← Bool.not_eq_true, Bool.and_eq_true, Bool.or_eq_true, Bool.not_eq_true', and_true, true_and, Option.some.injEq, Nat.beq_eq, Nat.blt_eq, Nat.ble_eq] at *
  all_goals omega

@[expose] public def recoveryHalfLife : Nat := 139

@[expose] public def recoveryBudget : Nat := 192

@[expose] public def targetHealthy (e : Nat) (k : Nat) : Bool := ((Nat.ble (650000) (e)) && (Nat.ble (k) (50000)))

@[expose] public def noCollapse (c : Nat) (e : Nat) (k : Nat) : Bool := (if contractiveCheck (c) then targetHealthy (e) (k) else false)

public theorem contractive_at_max : (contractiveCheck (995000) = true) := by
  rfl

public theorem contractive_above_max_rejected : (contractiveCheck (995001) = false) := by
  rfl

public theorem recovery_half_life_within_budget : (recoveryHalfLife <= recoveryBudget) := by
  intros
  subst_vars
  try set_option linter.unusedSimpArgs false in simp only [recoveryBudget, recoveryHalfLife, ← Bool.not_eq_true, Bool.and_eq_true, Bool.or_eq_true, Bool.not_eq_true', and_true, true_and, Option.some.injEq, Nat.beq_eq, Nat.blt_eq, Nat.ble_eq] at *
  all_goals omega

public theorem no_collapse_accepts_healthy : (noCollapse (995000) (650000) (0) = true) := by
  rfl

public theorem no_collapse_rejects_low_capacity : (noCollapse (995000) (649999) (0) = false) := by
  rfl

public theorem no_collapse_rejects_high_curvature : (noCollapse (995000) (650000) (50001) = false) := by
  rfl

end PostTrauma.Contraction
