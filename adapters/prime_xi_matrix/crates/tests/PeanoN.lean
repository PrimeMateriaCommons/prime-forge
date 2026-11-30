import Foundations.PeanoN.Nat
import Foundations.PeanoN.Order
import Foundations.PeanoN.Div
import Foundations.PeanoN.Int
import Foundations.PeanoN.Rat
import Foundations.PeanoN.Real
import Foundations.PeanoN.Complex
import Foundations.PeanoN.Finset
import Foundations.PeanoN.Order.All
import Foundations.PeanoN.Algebra
import Foundations.PeanoN.Analysis
import Foundations.PeanoN.NumberTheory

/-!
# Foundations: PeanoN (from-scratch core) Tests

Exercises the self-contained reconstruction of `ℕ` from Peano's axioms
(`Foundations.PeanoN.*`). Every assertion below is a theorem — no mathlib,
no `sorry`.
-/

namespace Foundations.PeanoN.Tests

open Foundations.PeanoN

set_option warn.classDefReducibility false

-- Peano axioms
theorem test_p1 (n : Nat) : Nat.zero ≠ Nat.succ n := Nat.zero_ne_succ n
theorem test_p2 {m n : Nat} (h : Nat.succ m = Nat.succ n) : m = n := Nat.succ_inj h
theorem test_induction {P : Nat → Prop} (h0 : P Nat.zero)
    (hS : ∀ n, P n → P (Nat.succ n)) : ∀ n, P n := Nat.induction_law P h0 hS

-- Arithmetic laws
theorem test_add_comm (m n : Nat) : Nat.add m n = Nat.add n m := Nat.add_comm m n
theorem test_add_assoc (m n k : Nat) : Nat.add (Nat.add m n) k = Nat.add m (Nat.add n k) :=
  Nat.add_assoc m n k
theorem test_mul_comm (m n : Nat) : Nat.mul m n = Nat.mul n m := Nat.mul_comm m n
theorem test_mul_assoc (m n k : Nat) : Nat.mul (Nat.mul m n) k = Nat.mul m (Nat.mul n k) :=
  Nat.mul_assoc m n k
theorem test_mul_add (m a b : Nat) : Nat.mul m (Nat.add a b) = Nat.add (Nat.mul m a) (Nat.mul m b) :=
  Nat.mul_add m a b

-- Order
theorem test_le_total (m n : Nat) : Nat.Le m n ∨ Nat.Le n m := Nat.le_total m n
theorem test_le_antisymm {m n : Nat} (h1 : Nat.Le m n) (h2 : Nat.Le n m) : m = n :=
  Nat.le_antisymm h1 h2
theorem test_well_ordering {P : Nat → Prop} (hex : ∃ n, P n) :
    ∃ m, P m ∧ ∀ n, P n → Nat.Le m n := Nat.well_ordering hex
theorem test_trichotomy (m n : Nat) : Nat.Lt m n ∨ m = n ∨ Nat.Lt n m := Nat.trichotomy m n

-- Subtraction
theorem test_sub_add (a b : Nat) : Nat.sub (Nat.add a b) a = b := Nat.sub_add a b
theorem test_sub_le (a b : Nat) : Nat.Le (Nat.sub a b) a := Nat.sub_le a b

-- Division and modulo
theorem test_div_mod (a b : Nat) (hb : b ≠ Nat.zero) :
    a = Nat.add (Nat.mul b (Nat.div a b)) (Nat.mod a b) := Nat.div_mod a b hb
theorem test_mod_lt (a b : Nat) (hb : b ≠ Nat.zero) : Nat.Lt (Nat.mod a b) b := Nat.mod_lt a b hb

-- Divisibility
theorem test_dvd_refl (a : Nat) : Nat.dvd a a := Nat.dvd_refl a
theorem test_one_dvd (a : Nat) : Nat.dvd Nat.one a := Nat.one_dvd a
theorem test_dvd_zero (a : Nat) : Nat.dvd a Nat.zero := Nat.dvd_zero a
theorem test_dvd_mul_right (a b : Nat) : Nat.dvd a (Nat.mul a b) := Nat.dvd_mul_right a b

-- Integers (ℤ)
theorem test_int_add_comm (a b : Int) : Int.add a b = Int.add b a := Int.add_comm a b
theorem test_int_mul_comm (a b : Int) : Int.mul a b = Int.mul b a := Int.mul_comm a b
theorem test_int_mul_assoc (a b c : Int) : Int.mul (Int.mul a b) c = Int.mul a (Int.mul b c) := Int.mul_assoc a b c

-- Rationals (ℚ)
theorem test_rat_add_comm (a b : Rat) : Rat.add a b = Rat.add b a := Rat.add_comm a b
theorem test_rat_mul_comm (a b : Rat) : Rat.mul a b = Rat.mul b a := Rat.mul_comm a b
theorem test_rat_dense {p q : Rat} (h : Rat.Lt p q) : ∃ m : Rat, Rat.Lt p m ∧ Rat.Lt m q := Rat.rat_dense h
theorem test_rat_archimedean (M : Rat) : ∃ n : Nat, Rat.Lt M (Rat.ofNat n) := Rat.rat_archimedean M

-- Reals (ℝ) - Phase P3 Gates
theorem test_real_archimedean (x : Real.Real) : ∃ n : Nat, Real.Lt x (Real.ofNat n) := Real.archimedean x
theorem test_real_zero_ne_one : Real.zero ≠ Real.one := Real.zero_ne_one
theorem test_real_le_refl (x : Real.Real) : Real.Le x x := Real.le_refl x
theorem test_real_le_trans {x y z : Real.Real} (h1 : Real.Le x y) (h2 : Real.Le y z) : Real.Le x z := Real.le_trans h1 h2
theorem test_real_le_antisymm {x y : Real.Real} (h1 : Real.Le x y) (h2 : Real.Le y x) : x = y := Real.le_antisymm h1 h2
theorem test_real_exists_lub {S : Real.Real → Prop} (hne : ∃ x : Real.Real, S x) (hbd : ∃ B : Real.Real, Real.IsUpperBound S B) :
    ∃ s : Real.Real, Real.IsLUB S s := Real.exists_lub hne hbd

-- Complex (ℂ) - Phase P4 Gates
theorem test_complex_zero_ne_one : (0 : Complex) ≠ 1 := Complex.zero_ne_one
theorem test_complex_I_ne_zero : Complex.I ≠ 0 := Complex.I_ne_zero
theorem test_complex_I_ne_one : Complex.I ≠ 1 := Complex.I_ne_one
theorem test_complex_add_re (z w : Complex) : (z + w).re = Real.add z.re w.re := Complex.add_re z w
theorem test_complex_conj_neg (z : Complex) : Complex.conj (-z) = - Complex.conj z := Complex.conj_neg z
theorem test_complex_root_zero_poly : Complex.IsRoot [0] 0 := Complex.root_zero_poly
theorem test_complex_polyX_isNonConstant : Complex.IsNonConstant Complex.polyX := Complex.polyX_isNonConstant
theorem test_complex_algebraically_closed_prop : Complex.algebraicallyClosed = Complex.algebraicallyClosedProp := rfl

-- Finset (Finite Sets & Combinatorics) - Phase P5 Gates
theorem test_finset_card_empty : Finset.card (Finset.empty : Finset Nat) = 0 := Finset.card_empty
theorem test_finset_card_singleton (a : Nat) : Finset.card (Finset.singleton a) = 1 := Finset.card_singleton a
theorem test_finset_not_mem_empty (a : Nat) : ¬ (a ∈ (Finset.empty : Finset Nat)) := Finset.not_mem_empty a
theorem test_finset_mem_singleton_self (a : Nat) : a ∈ Finset.singleton a := Finset.mem_singleton_self a
theorem test_finset_card_powerset (s : Finset Nat) : Finset.card (Finset.powerset s) = 2 ^ Finset.card s := Finset.card_powerset s
theorem test_finset_card_powerset_empty : Finset.card (Finset.powerset (Finset.empty : Finset Nat)) = 1 := by
  rw [Finset.card_powerset, Finset.card_empty]
theorem test_finset_bind_empty (f : Nat → Finset Nat) :
    Finset.bind (Finset.empty : Finset Nat) f = Finset.empty := Finset.bind_empty f
theorem test_finset_sup_empty (f : Nat → _root_.Nat) :
    Finset.sup (Finset.empty : Finset Nat) f = 0 := Finset.sup_empty f

-- Order Theory - Phase P6 Gates
def test_complete_lattice_prop : Order.CompleteLattice Prop := inferInstance
theorem test_complete_lattice_sSup_empty :
    (Order.CompleteLattice.sSup (fun _ => False) : Prop) = False :=
  Order.CompleteLattice.sSup_empty
theorem test_complete_lattice_sInf_empty :
    (Order.CompleteLattice.sInf (fun _ => False) : Prop) = True :=
  Order.CompleteLattice.sInf_empty

-- Abstract Algebra - Phase P6 Gates
def test_algebra_nat_add_monoid : Algebra.AddMonoid Nat := inferInstance
def test_algebra_int_add_abelian_group : Algebra.AddAbelianGroup Int := inferInstance
def test_algebra_rat_add_abelian_group : Algebra.AddAbelianGroup Rat := inferInstance
def test_algebra_nat_semiring : Algebra.Semiring Nat := inferInstance
def test_algebra_int_comm_ring : Algebra.CommRing Int := inferInstance
def test_algebra_rat_comm_ring : Algebra.CommRing Rat := inferInstance
noncomputable def test_algebra_rat_field : Algebra.Field Rat := inferInstance
noncomputable def test_algebra_real_field : Algebra.Field Real.Real := inferInstance
noncomputable def test_algebra_complex_field : Algebra.Field Complex := inferInstance
theorem test_rat_field_one_ne_zero :
    (Algebra.Semiring.one : Rat) ≠ (Algebra.Semiring.zero : Rat) :=
  Algebra.Field.one_ne_zero

-- Real Analysis - Phase P7 Gates
theorem test_real_zero_lt_one : Real.Lt Real.zero Real.one :=
  Analysis.real_zero_lt_one
noncomputable def test_real_metric_space : Analysis.MetricSpace Real.Real := inferInstance
theorem test_real_metric_complete : Analysis.MetricSpace.Complete Real.Real :=
  Analysis.real_metric_complete
theorem test_metric_is_open_empty : Analysis.MetricSpace.IsOpen (fun _ : Real.Real => False) :=
  Analysis.MetricSpace.is_open_empty
theorem test_metric_is_open_univ : Analysis.MetricSpace.IsOpen (fun _ : Real.Real => True) :=
  Analysis.MetricSpace.is_open_univ
theorem test_metric_is_closed_empty : Analysis.MetricSpace.IsClosed (fun _ : Real.Real => False) :=
  Analysis.MetricSpace.is_closed_empty
theorem test_limit_const (c k : Real.Real) : Analysis.HasLimitAt (fun _ => k) c k :=
  Analysis.limit_const c k
theorem test_limit_id (c : Real.Real) : Analysis.HasLimitAt (fun x => x) c c :=
  Analysis.limit_id c
theorem test_continuous_id : Analysis.Continuous (fun x : Real.Real => x) :=
  Analysis.continuous_id
theorem test_continuous_const (k : Real.Real) : Analysis.Continuous (fun _ : Real.Real => k) :=
  Analysis.continuous_const k
theorem test_continuous_comp {f g : Real.Real → Real.Real} {x0 : Real.Real}
    (hf : Analysis.ContinuousAt f x0) (hg : Analysis.ContinuousAt g (f x0)) :
    Analysis.ContinuousAt (fun x => g (f x)) x0 :=
  Analysis.continuous_comp hf hg

-- Number Theory - Phase P8 Gates
theorem test_fta_list_prod_nil : NumberTheory.listProd [] = Nat.one := rfl
theorem test_fta_list_prod_singleton (p : Nat) : NumberTheory.listProd [p] = p :=
  NumberTheory.listProd_singleton p
theorem test_fta_uniqueness {n : Nat} {l1 l2 : List Nat}
    (hl1 : NumberTheory.AllPrime l1) (hl2 : NumberTheory.AllPrime l2)
    (h1 : NumberTheory.listProd l1 = n) (h2 : NumberTheory.listProd l2 = n) :
    ∀ p : Nat, p ∈ l1 ↔ p ∈ l2 :=
  Nat.prime_factorization_unique hl1 hl2 h1 h2
theorem test_modular_refl (m a : Nat) : NumberTheory.CongMod m a a :=
  NumberTheory.cong_refl m a
theorem test_euler_pow_zero (b : Nat) : NumberTheory.pow b Nat.zero = Nat.one := rfl
theorem test_euler_totient_one : NumberTheory.totient Nat.one = Nat.one :=
  NumberTheory.totient_one
theorem test_sl2z_id_a : NumberTheory.sl2z_id.a = Int.one := rfl
theorem test_ramanujan_tau_one : NumberTheory.ramanujan_tau Nat.one = Int.one :=
  NumberTheory.ramanujan_tau_one

end Foundations.PeanoN.Tests
