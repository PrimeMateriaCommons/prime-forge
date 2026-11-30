import Init.Data.Rat.Basic

namespace P2CCore

theorem coupling_bound
    (gamma S eta : Rat)
    (_h_nonzero : S + eta ≠ 0) :
    (gamma / (S + eta)) * (S + eta) = gamma := by
  field_simp [div_eq_mul_inv, _h_nonzero]

end P2CCore
