/-
  PrismCode Peano Arithmetic Formalization
-/

namespace PrismCode.Peano

inductive PeanoNat where
  | zero : PeanoNat
  | succ : PeanoNat -> PeanoNat

def add : PeanoNat -> PeanoNat -> PeanoNat
  | PeanoNat.zero, b => b
  | PeanoNat.succ a, b => PeanoNat.succ (add a b)

def mul : PeanoNat -> PeanoNat -> PeanoNat
  | PeanoNat.zero, _ => PeanoNat.zero
  | PeanoNat.succ a, b => add b (mul a b)

theorem add_zero (a : PeanoNat) : add a PeanoNat.zero = a := by
  induction a with
  | zero => rfl
  | succ n ih => 
    simp [add]
    exact ih

theorem zero_add (a : PeanoNat) : add PeanoNat.zero a = a := rfl

theorem succ_add (a b : PeanoNat) : add (PeanoNat.succ a) b = PeanoNat.succ (add a b) := rfl

end PrismCode.Peano
