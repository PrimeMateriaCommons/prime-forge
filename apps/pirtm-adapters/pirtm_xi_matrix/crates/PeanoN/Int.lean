import Foundations.PeanoN.Div

set_option autoImplicit false
set_option relaxedAutoImplicit false

namespace Foundations.PeanoN

namespace Int

def PreInt := Nat × Nat

def Rel (p1 p2 : PreInt) : Prop :=
  Nat.add p1.1 p2.2 = Nat.add p2.1 p1.2

theorem rel_refl (p : PreInt) : Rel p p := by
  rfl

theorem rel_symm {p1 p2 : PreInt} (h : Rel p1 p2) : Rel p2 p1 := by
  exact h.symm

theorem rel_trans {p1 p2 p3 : PreInt} (h1 : Rel p1 p2) (h2 : Rel p2 p3) : Rel p1 p3 := by
  have h_sum : Nat.add (Nat.add p1.1 p2.2) (Nat.add p2.1 p3.2) =
               Nat.add (Nat.add p2.1 p1.2) (Nat.add p3.1 p2.2) := by
    rw [h1, h2]
  have h_left : Nat.add (Nat.add p1.1 p2.2) (Nat.add p2.1 p3.2) =
                Nat.add (Nat.add p1.1 p3.2) (Nat.add p2.1 p2.2) := by
    calc
      Nat.add (Nat.add p1.1 p2.2) (Nat.add p2.1 p3.2)
        = Nat.add p1.1 (Nat.add p2.2 (Nat.add p2.1 p3.2)) := by rw [Nat.add_assoc]
      _ = Nat.add p1.1 (Nat.add (Nat.add p2.2 p2.1) p3.2) := by rw [← Nat.add_assoc p2.2 p2.1 p3.2]
      _ = Nat.add p1.1 (Nat.add (Nat.add p2.1 p2.2) p3.2) := by rw [Nat.add_comm p2.2 p2.1]
      _ = Nat.add p1.1 (Nat.add p3.2 (Nat.add p2.1 p2.2)) := by rw [Nat.add_comm (Nat.add p2.1 p2.2) p3.2]
      _ = Nat.add (Nat.add p1.1 p3.2) (Nat.add p2.1 p2.2) := by rw [← Nat.add_assoc]
  have h_right : Nat.add (Nat.add p2.1 p1.2) (Nat.add p3.1 p2.2) =
                 Nat.add (Nat.add p3.1 p1.2) (Nat.add p2.1 p2.2) := by
    calc
      Nat.add (Nat.add p2.1 p1.2) (Nat.add p3.1 p2.2)
        = Nat.add (Nat.add p1.2 p2.1) (Nat.add p3.1 p2.2) := by rw [Nat.add_comm p2.1 p1.2]
      _ = Nat.add p1.2 (Nat.add p2.1 (Nat.add p3.1 p2.2)) := by rw [Nat.add_assoc]
      _ = Nat.add p1.2 (Nat.add (Nat.add p2.1 p3.1) p2.2) := by rw [← Nat.add_assoc p2.1 p3.1 p2.2]
      _ = Nat.add p1.2 (Nat.add (Nat.add p3.1 p2.1) p2.2) := by rw [Nat.add_comm p2.1 p3.1]
      _ = Nat.add p1.2 (Nat.add p3.1 (Nat.add p2.1 p2.2)) := by rw [Nat.add_assoc p3.1 p2.1 p2.2]
      _ = Nat.add (Nat.add p1.2 p3.1) (Nat.add p2.1 p2.2) := by rw [← Nat.add_assoc]
      _ = Nat.add (Nat.add p3.1 p1.2) (Nat.add p2.1 p2.2) := by rw [Nat.add_comm p1.2 p3.1]
  rw [h_left, h_right] at h_sum
  exact Nat.add_right_cancel h_sum

instance intSetoid : Setoid PreInt where
  r := Rel
  iseqv := {
    refl := rel_refl
    symm := rel_symm
    trans := rel_trans
  }

end Int

def Int := Quotient Int.intSetoid

namespace Int

def mk (a b : Nat) : Int :=
  Quotient.mk intSetoid (a, b)

def zero : Int := mk Nat.zero Nat.zero

def one : Int := mk Nat.one Nat.zero

def ofNat (n : Nat) : Int := mk n Nat.zero

def neg (x : Int) : Int :=
  Quotient.liftOn x (fun p => mk p.2 p.1) (by
    intro ⟨a1, b1⟩ ⟨a2, b2⟩ h
    apply Quotient.sound
    show Nat.add b1 a2 = Nat.add b2 a1
    change Nat.add a1 b2 = Nat.add a2 b1 at h
    calc
      Nat.add b1 a2 = Nat.add a2 b1 := by rw [Nat.add_comm]
      _ = Nat.add a1 b2 := h.symm
      _ = Nat.add b2 a1 := by rw [Nat.add_comm]
  )

def add (x y : Int) : Int :=
  Quotient.liftOn₂ x y (fun p1 p2 => mk (Nat.add p1.1 p2.1) (Nat.add p1.2 p2.2)) (by
    intro ⟨a1, b1⟩ ⟨c1, d1⟩ ⟨a2, b2⟩ ⟨c2, d2⟩ h1 h2
    apply Quotient.sound
    show Nat.add (Nat.add a1 c1) (Nat.add b2 d2) = Nat.add (Nat.add a2 c2) (Nat.add b1 d1)
    change Nat.add a1 b2 = Nat.add a2 b1 at h1
    change Nat.add c1 d2 = Nat.add c2 d1 at h2
    calc
      Nat.add (Nat.add a1 c1) (Nat.add b2 d2)
        = Nat.add (Nat.add a1 b2) (Nat.add c1 d2) := by
          rw [Nat.add_assoc a1 c1, ← Nat.add_assoc c1 b2 d2, Nat.add_comm c1 b2,
              Nat.add_assoc b2 c1 d2, ← Nat.add_assoc a1 b2, Nat.add_assoc]
      _ = Nat.add (Nat.add a2 b1) (Nat.add c2 d1) := by rw [h1, h2]
      _ = Nat.add (Nat.add a2 c2) (Nat.add b1 d1) := by
          rw [Nat.add_assoc a2 b1, ← Nat.add_assoc b1 c2 d1, Nat.add_comm b1 c2,
              Nat.add_assoc c2 b1 d1, ← Nat.add_assoc a2 c2, Nat.add_assoc]
  )

def sub (x y : Int) : Int := add x (neg y)

theorem add_comm (x y : Int) : add x y = add y x := by
  refine Quotient.inductionOn₂ x y (fun ⟨a, b⟩ ⟨c, d⟩ => ?_)
  apply Quotient.sound
  show Nat.add (Nat.add a c) (Nat.add d b) = Nat.add (Nat.add c a) (Nat.add b d)
  rw [Nat.add_comm a c, Nat.add_comm d b]

theorem zero_add (x : Int) : add zero x = x := by
  refine Quotient.inductionOn x (fun ⟨a, b⟩ => ?_)
  apply Quotient.sound
  show Nat.add (Nat.add Nat.zero a) b = Nat.add a (Nat.add Nat.zero b)
  rw [Nat.zero_add a, Nat.zero_add b]

theorem add_zero (x : Int) : add x zero = x := by
  rw [add_comm, zero_add]

theorem add_left_neg (x : Int) : add (neg x) x = zero := by
  refine Quotient.inductionOn x (fun ⟨a, b⟩ => ?_)
  apply Quotient.sound
  show Nat.add (Nat.add b a) Nat.zero = Nat.add Nat.zero (Nat.add a b)
  rw [Nat.add_zero, Nat.zero_add, Nat.add_comm b a]

theorem add_right_neg (x : Int) : add x (neg x) = zero := by
  rw [add_comm, add_left_neg]

theorem ofNat_zero : ofNat Nat.zero = zero := rfl

theorem ofNat_add (a b : Nat) : ofNat (Nat.add a b) = add (ofNat a) (ofNat b) := by
  apply Quotient.sound
  show Nat.add (Nat.add a b) (Nat.add Nat.zero Nat.zero) =
       Nat.add (Nat.add a Nat.zero) (Nat.add b Nat.zero)
  rw [Nat.add_zero, Nat.add_zero, Nat.add_zero, Nat.add_zero]

theorem add_assoc (x y z : Int) : add (add x y) z = add x (add y z) := by
  refine Quotient.inductionOn x (fun ⟨a1, b1⟩ => ?_)
  refine Quotient.inductionOn y (fun ⟨a2, b2⟩ => ?_)
  refine Quotient.inductionOn z (fun ⟨a3, b3⟩ => ?_)
  apply Quotient.sound
  show Nat.add (Nat.add (Nat.add a1 a2) a3) (Nat.add b1 (Nat.add b2 b3)) =
       Nat.add (Nat.add a1 (Nat.add a2 a3)) (Nat.add (Nat.add b1 b2) b3)
  rw [Nat.add_assoc a1 a2 a3, Nat.add_assoc b1 b2 b3]

theorem neg_neg (x : Int) : neg (neg x) = x := by
  refine Quotient.inductionOn x (fun ⟨a, b⟩ => ?_)
  apply Quotient.sound
  rfl

theorem neg_add (x y : Int) : neg (add x y) = add (neg x) (neg y) := by
  refine Quotient.inductionOn₂ x y (fun ⟨a, b⟩ ⟨c, d⟩ => ?_)
  apply Quotient.sound
  rfl

theorem neg_inj {x y : Int} (h : neg x = neg y) : x = y := by
  have h2 := congrArg neg h
  rw [neg_neg, neg_neg] at h2
  exact h2

theorem sub_self (x : Int) : sub x x = zero := add_right_neg x

theorem sub_add_cancel (x y : Int) : add (sub x y) y = x := by
  calc
    add (sub x y) y = add (add x (neg y)) y := rfl
    _ = add x (add (neg y) y) := by rw [add_assoc]
    _ = add x zero := by rw [add_left_neg]
    _ = x := by rw [add_zero]

theorem add_sub_cancel (x y : Int) : sub (add x y) y = x := by
  calc
    sub (add x y) y = add (add x y) (neg y) := rfl
    _ = add x (add y (neg y)) := by rw [add_assoc]
    _ = add x zero := by rw [add_right_neg]
    _ = x := by rw [add_zero]

def mulPre (p1 p2 : PreInt) : PreInt :=
  (Nat.add (Nat.mul p1.1 p2.1) (Nat.mul p1.2 p2.2),
   Nat.add (Nat.mul p1.1 p2.2) (Nat.mul p1.2 p2.1))

theorem mulPre_comm (p1 p2 : PreInt) : mulPre p1 p2 = mulPre p2 p1 := by
  show (Nat.add (Nat.mul p1.1 p2.1) (Nat.mul p1.2 p2.2),
        Nat.add (Nat.mul p1.1 p2.2) (Nat.mul p1.2 p2.1)) =
       (Nat.add (Nat.mul p2.1 p1.1) (Nat.mul p2.2 p1.2),
        Nat.add (Nat.mul p2.1 p1.2) (Nat.mul p2.2 p1.1))
  have h1 : Nat.add (Nat.mul p1.1 p2.1) (Nat.mul p1.2 p2.2) =
            Nat.add (Nat.mul p2.1 p1.1) (Nat.mul p2.2 p1.2) := by
    rw [Nat.mul_comm p1.1 p2.1, Nat.mul_comm p1.2 p2.2]
  have h2 : Nat.add (Nat.mul p1.1 p2.2) (Nat.mul p1.2 p2.1) =
            Nat.add (Nat.mul p2.1 p1.2) (Nat.mul p2.2 p1.1) := by
    rw [Nat.mul_comm p1.1 p2.2, Nat.mul_comm p1.2 p2.1, Nat.add_comm]
  exact Prod.ext h1 h2

theorem rel_mulPre_left {p1 p2 : PreInt} (h : Rel p1 p2) (q : PreInt) :
    Rel (mulPre p1 q) (mulPre p2 q) := by
  rcases p1 with ⟨a1, b1⟩
  rcases p2 with ⟨a2, b2⟩
  rcases q with ⟨c, d⟩
  change Nat.add a1 b2 = Nat.add a2 b1 at h
  show Nat.add (Nat.add (Nat.mul a1 c) (Nat.mul b1 d)) (Nat.add (Nat.mul a2 d) (Nat.mul b2 c)) =
       Nat.add (Nat.add (Nat.mul a2 c) (Nat.mul b2 d)) (Nat.add (Nat.mul a1 d) (Nat.mul b1 c))
  have h_left :
      Nat.add (Nat.add (Nat.mul a1 c) (Nat.mul b1 d)) (Nat.add (Nat.mul a2 d) (Nat.mul b2 c)) =
      Nat.add (Nat.mul (Nat.add a1 b2) c) (Nat.mul (Nat.add a2 b1) d) := by
    calc
      Nat.add (Nat.add (Nat.mul a1 c) (Nat.mul b1 d)) (Nat.add (Nat.mul a2 d) (Nat.mul b2 c))
        = Nat.add (Nat.add (Nat.mul a1 c) (Nat.mul b1 d)) (Nat.add (Nat.mul b2 c) (Nat.mul a2 d)) := by
            rw [Nat.add_comm (Nat.mul a2 d) (Nat.mul b2 c)]
      _ = Nat.add (Nat.add (Nat.mul a1 c) (Nat.mul b2 c)) (Nat.add (Nat.mul b1 d) (Nat.mul a2 d)) := by
            rw [Nat.add_add_add_comm]
      _ = Nat.add (Nat.mul (Nat.add a1 b2) c) (Nat.mul (Nat.add b1 a2) d) := by
            rw [← Nat.add_mul a1 b2 c, ← Nat.add_mul b1 a2 d]
      _ = Nat.add (Nat.mul (Nat.add a1 b2) c) (Nat.mul (Nat.add a2 b1) d) := by
            rw [Nat.add_comm b1 a2]
  have h_right :
      Nat.add (Nat.add (Nat.mul a2 c) (Nat.mul b2 d)) (Nat.add (Nat.mul a1 d) (Nat.mul b1 c)) =
      Nat.add (Nat.mul (Nat.add a2 b1) c) (Nat.mul (Nat.add a1 b2) d) := by
    calc
      Nat.add (Nat.add (Nat.mul a2 c) (Nat.mul b2 d)) (Nat.add (Nat.mul a1 d) (Nat.mul b1 c))
        = Nat.add (Nat.add (Nat.mul a2 c) (Nat.mul b2 d)) (Nat.add (Nat.mul b1 c) (Nat.mul a1 d)) := by
            rw [Nat.add_comm (Nat.mul a1 d) (Nat.mul b1 c)]
      _ = Nat.add (Nat.add (Nat.mul a2 c) (Nat.mul b1 c)) (Nat.add (Nat.mul b2 d) (Nat.mul a1 d)) := by
            rw [Nat.add_add_add_comm]
      _ = Nat.add (Nat.mul (Nat.add a2 b1) c) (Nat.mul (Nat.add b2 a1) d) := by
            rw [← Nat.add_mul a2 b1 c, ← Nat.add_mul b2 a1 d]
      _ = Nat.add (Nat.mul (Nat.add a2 b1) c) (Nat.mul (Nat.add a1 b2) d) := by
            rw [Nat.add_comm b2 a1]
  rw [h_left, h_right, h]

theorem rel_mulPre_right (p : PreInt) {q1 q2 : PreInt} (h : Rel q1 q2) :
    Rel (mulPre p q1) (mulPre p q2) := by
  rw [mulPre_comm p q1, mulPre_comm p q2]
  exact rel_mulPre_left h p

theorem rel_mulPre {p1 p2 q1 q2 : PreInt} (hp : Rel p1 p2) (hq : Rel q1 q2) :
    Rel (mulPre p1 q1) (mulPre p2 q2) :=
  rel_trans (rel_mulPre_left hp q1) (rel_mulPre_right p2 hq)

def mul (x y : Int) : Int :=
  Quotient.liftOn₂ x y (fun p1 p2 => Quotient.mk intSetoid (mulPre p1 p2)) (by
    intro p1 q1 p2 q2 hp hq
    apply Quotient.sound
    exact rel_mulPre hp hq
  )

theorem mul_comm (x y : Int) : mul x y = mul y x := by
  refine Quotient.inductionOn₂ x y (fun p1 p2 => ?_)
  apply Quotient.sound
  rw [mulPre_comm]
  exact rel_refl _

theorem zero_mul (x : Int) : mul zero x = zero := by
  refine Quotient.inductionOn x (fun ⟨a, b⟩ => ?_)
  apply Quotient.sound
  change Nat.add (Nat.add (Nat.mul Nat.zero a) (Nat.mul Nat.zero b)) Nat.zero =
         Nat.add Nat.zero (Nat.add (Nat.mul Nat.zero b) (Nat.mul Nat.zero a))
  rw [Nat.zero_mul a, Nat.zero_mul b]
  rfl

theorem mul_zero (x : Int) : mul x zero = zero := by
  rw [mul_comm, zero_mul]

theorem one_mul (x : Int) : mul one x = x := by
  refine Quotient.inductionOn x (fun ⟨a, b⟩ => ?_)
  apply Quotient.sound
  show Nat.add (Nat.add (Nat.mul Nat.one a) (Nat.mul Nat.zero b)) b =
       Nat.add a (Nat.add (Nat.mul Nat.one b) (Nat.mul Nat.zero a))
  rw [Nat.one_mul, Nat.zero_mul, Nat.one_mul, Nat.zero_mul,
      Nat.add_zero, Nat.add_zero, Nat.add_comm a b]

theorem mul_one (x : Int) : mul x one = x := by
  rw [mul_comm, one_mul]

theorem mul_add (x y z : Int) : mul x (add y z) = add (mul x y) (mul x z) := by
  refine Quotient.inductionOn x (fun ⟨a, b⟩ => ?_)
  refine Quotient.inductionOn y (fun ⟨c, d⟩ => ?_)
  refine Quotient.inductionOn z (fun ⟨e, f⟩ => ?_)
  apply Quotient.sound
  have h1 : Nat.add (Nat.mul a (Nat.add c e)) (Nat.mul b (Nat.add d f)) =
            Nat.add (Nat.add (Nat.mul a c) (Nat.mul b d)) (Nat.add (Nat.mul a e) (Nat.mul b f)) := by
    rw [Nat.mul_add a c e, Nat.mul_add b d f]
    rw [Nat.add_add_add_comm (Nat.mul a c) (Nat.mul a e) (Nat.mul b d) (Nat.mul b f)]
  have h2 : Nat.add (Nat.mul a (Nat.add d f)) (Nat.mul b (Nat.add c e)) =
            Nat.add (Nat.add (Nat.mul a d) (Nat.mul b c)) (Nat.add (Nat.mul a f) (Nat.mul b e)) := by
    rw [Nat.mul_add a d f, Nat.mul_add b c e]
    rw [Nat.add_add_add_comm (Nat.mul a d) (Nat.mul a f) (Nat.mul b c) (Nat.mul b e)]
  show Nat.add (Nat.add (Nat.mul a (Nat.add c e)) (Nat.mul b (Nat.add d f)))
               (Nat.add (Nat.add (Nat.mul a d) (Nat.mul b c)) (Nat.add (Nat.mul a f) (Nat.mul b e))) =
       Nat.add (Nat.add (Nat.add (Nat.mul a c) (Nat.mul b d)) (Nat.add (Nat.mul a e) (Nat.mul b f)))
               (Nat.add (Nat.mul a (Nat.add d f)) (Nat.mul b (Nat.add c e)))
  rw [h1, h2]

theorem add_mul (x y z : Int) : mul (add x y) z = add (mul x z) (mul y z) := by
  rw [mul_comm (add x y) z, mul_add, mul_comm z x, mul_comm z y]

theorem mul_assoc (x y z : Int) : mul (mul x y) z = mul x (mul y z) := by
  refine Quotient.inductionOn x (fun ⟨a, b⟩ => ?_)
  refine Quotient.inductionOn y (fun ⟨c, d⟩ => ?_)
  refine Quotient.inductionOn z (fun ⟨e, f⟩ => ?_)
  apply Quotient.sound
  have h1 :
      Nat.add (Nat.mul (Nat.add (Nat.mul a c) (Nat.mul b d)) e)
              (Nat.mul (Nat.add (Nat.mul a d) (Nat.mul b c)) f) =
      Nat.add (Nat.mul a (Nat.add (Nat.mul c e) (Nat.mul d f)))
              (Nat.mul b (Nat.add (Nat.mul c f) (Nat.mul d e))) := by
    rw [Nat.add_mul, Nat.add_mul, Nat.mul_add, Nat.mul_add]
    rw [Nat.mul_assoc a c e, Nat.mul_assoc b d e, Nat.mul_assoc a d f, Nat.mul_assoc b c f]
    rw [Nat.add_add_add_comm (Nat.mul a (Nat.mul c e)) (Nat.mul b (Nat.mul d e))
                             (Nat.mul a (Nat.mul d f)) (Nat.mul b (Nat.mul c f))]
    rw [Nat.add_comm (Nat.mul b (Nat.mul d e)) (Nat.mul b (Nat.mul c f))]
  have h2 :
      Nat.add (Nat.mul (Nat.add (Nat.mul a c) (Nat.mul b d)) f)
              (Nat.mul (Nat.add (Nat.mul a d) (Nat.mul b c)) e) =
      Nat.add (Nat.mul a (Nat.add (Nat.mul c f) (Nat.mul d e)))
              (Nat.mul b (Nat.add (Nat.mul c e) (Nat.mul d f))) := by
    rw [Nat.add_mul, Nat.add_mul, Nat.mul_add, Nat.mul_add]
    rw [Nat.mul_assoc a c f, Nat.mul_assoc b d f, Nat.mul_assoc a d e, Nat.mul_assoc b c e]
    rw [Nat.add_add_add_comm (Nat.mul a (Nat.mul c f)) (Nat.mul b (Nat.mul d f))
                             (Nat.mul a (Nat.mul d e)) (Nat.mul b (Nat.mul c e))]
    rw [Nat.add_comm (Nat.mul b (Nat.mul d f)) (Nat.mul b (Nat.mul c e))]
  show Nat.add (Nat.add (Nat.mul (Nat.add (Nat.mul a c) (Nat.mul b d)) e)
                        (Nat.mul (Nat.add (Nat.mul a d) (Nat.mul b c)) f))
               (Nat.add (Nat.mul a (Nat.add (Nat.mul c f) (Nat.mul d e)))
                        (Nat.mul b (Nat.add (Nat.mul c e) (Nat.mul d f)))) =
       Nat.add (Nat.add (Nat.mul a (Nat.add (Nat.mul c e) (Nat.mul d f)))
                        (Nat.mul b (Nat.add (Nat.mul c f) (Nat.mul d e))))
               (Nat.add (Nat.mul (Nat.add (Nat.mul a c) (Nat.mul b d)) f)
                        (Nat.mul (Nat.add (Nat.mul a d) (Nat.mul b c)) e))
  rw [h1, h2]

/-- Commutative shuffle for four-way multiplication: `(ab)(cd) = (ac)(bd)`. -/
theorem mul_mul_mul_comm (a b c d : Int) :
    mul (mul a b) (mul c d) = mul (mul a c) (mul b d) := by
  calc
    mul (mul a b) (mul c d) = mul a (mul b (mul c d)) := by rw [mul_assoc]
    _ = mul a (mul (mul b c) d) := by rw [← mul_assoc b c d]
    _ = mul a (mul (mul c b) d) := by rw [mul_comm b c]
    _ = mul a (mul c (mul b d)) := by rw [mul_assoc c b d]
    _ = mul (mul a c) (mul b d) := by rw [← mul_assoc a c]

/-- Commutative shuffle for three-way multiplication on the left: `a(bc) = b(ac)`. -/
theorem mul_left_comm (a b c : Int) : mul a (mul b c) = mul b (mul a c) := by
  rw [← mul_assoc, mul_comm a b, mul_assoc]

/-- Commutative shuffle for three-way multiplication on the right: `(ab)c = (ac)b`. -/
theorem mul_right_comm (a b c : Int) : mul (mul a b) c = mul (mul a c) b := by
  rw [mul_assoc, mul_comm b c, ← mul_assoc]

/-- Commutative shuffle for middle factors: `(XA)(CB) = (XB)(CA)`. -/
theorem mul_mul_swap (X A B C : Int) :
    mul (mul X A) (mul C B) = mul (mul X B) (mul C A) := by
  calc
    mul (mul X A) (mul C B) = mul (mul X C) (mul A B) := by rw [mul_mul_mul_comm]
    _ = mul (mul X C) (mul B A) := by rw [mul_comm A B]
    _ = mul (mul X B) (mul C A) := by rw [mul_mul_mul_comm X C B A]


theorem neg_mul (x y : Int) : mul (neg x) y = neg (mul x y) := by
  refine Quotient.inductionOn₂ x y (fun ⟨a, b⟩ ⟨c, d⟩ => ?_)
  apply Quotient.sound
  change Nat.add (Nat.add (Nat.mul b c) (Nat.mul a d)) (Nat.add (Nat.mul a c) (Nat.mul b d)) =
         Nat.add (Nat.add (Nat.mul a d) (Nat.mul b c)) (Nat.add (Nat.mul b d) (Nat.mul a c))
  rw [Nat.add_comm (Nat.mul b c) (Nat.mul a d), Nat.add_comm (Nat.mul a c) (Nat.mul b d)]

theorem mul_neg (x y : Int) : mul x (neg y) = neg (mul x y) := by
  rw [mul_comm x (neg y), neg_mul y x, mul_comm y x]

theorem ofNat_one : ofNat Nat.one = one := rfl

theorem ofNat_mul (a b : Nat) : ofNat (Nat.mul a b) = mul (ofNat a) (ofNat b) := by
  apply Quotient.sound
  change Nat.add (Nat.mul a b) (Nat.add (Nat.mul a Nat.zero) (Nat.mul Nat.zero b)) =
         Nat.add (Nat.add (Nat.mul a b) (Nat.mul Nat.zero Nat.zero)) Nat.zero
  rw [Nat.mul_zero, Nat.zero_mul, Nat.mul_zero, Nat.add_zero, Nat.add_zero, Nat.add_zero]

theorem ofNat_inj {a b : Nat} (h : ofNat a = ofNat b) : a = b := by
  have h_sound : Rel (a, Nat.zero) (b, Nat.zero) := Quotient.exact h
  change Nat.add a Nat.zero = Nat.add b Nat.zero at h_sound
  rw [Nat.add_zero, Nat.add_zero] at h_sound
  exact h_sound

theorem ofNat_ne_zero {k : Nat} (hk : k ≠ Nat.zero) : ofNat k ≠ zero := by
  intro h
  exact hk (ofNat_inj h)

theorem neg_zero : neg zero = zero := rfl

theorem int_cases (x : Int) :
    x = zero ∨
    (∃ k : Nat, k ≠ Nat.zero ∧ x = ofNat k) ∨
    (∃ k : Nat, k ≠ Nat.zero ∧ x = neg (ofNat k)) := by
  refine Quotient.inductionOn x (fun ⟨a, b⟩ => ?_)
  rcases Nat.trichotomy a b with hlt | heq | hgt
  · rcases hlt with ⟨d, hd⟩
    have hd_succ : b = Nat.add a (Nat.succ d) := by
      calc
        b = Nat.add (Nat.succ a) d := hd.symm
        _ = Nat.succ (Nat.add a d) := by rw [Nat.succ_add]
        _ = Nat.add a (Nat.succ d) := by rw [Nat.add_succ]
    right; right
    refine ⟨Nat.succ d, fun h => Nat.zero_ne_succ d h.symm, ?_⟩
    apply Quotient.sound
    show Nat.add a (Nat.succ d) = Nat.add Nat.zero b
    rw [Nat.zero_add]
    exact hd_succ.symm
  · left
    apply Quotient.sound
    show Nat.add a Nat.zero = Nat.add Nat.zero b
    rw [Nat.add_zero, Nat.zero_add, heq]
  · rcases hgt with ⟨d, hd⟩
    have hd_succ : a = Nat.add b (Nat.succ d) := by
      calc
        a = Nat.add (Nat.succ b) d := hd.symm
        _ = Nat.succ (Nat.add b d) := by rw [Nat.succ_add]
        _ = Nat.add b (Nat.succ d) := by rw [Nat.add_succ]
    right; left
    refine ⟨Nat.succ d, fun h => Nat.zero_ne_succ d h.symm, ?_⟩
    apply Quotient.sound
    show Nat.add a Nat.zero = Nat.add (Nat.succ d) b
    rw [Nat.add_zero, Nat.add_comm (Nat.succ d) b]
    exact hd_succ
  
theorem mul_cancel_ofNat_pre (a b c d k : Nat) (hk : k ≠ Nat.zero)
    (h : mul (mk a b) (ofNat k) = mul (mk c d) (ofNat k)) : mk a b = mk c d := by
  have h_sound : Rel (Nat.add (Nat.mul a k) (Nat.mul b Nat.zero),
                     Nat.add (Nat.mul a Nat.zero) (Nat.mul b k))
                    (Nat.add (Nat.mul c k) (Nat.mul d Nat.zero),
                     Nat.add (Nat.mul c Nat.zero) (Nat.mul d k)) :=
    Quotient.exact h
  change Nat.add (Nat.add (Nat.mul a k) (Nat.mul b Nat.zero))
                 (Nat.add (Nat.mul c Nat.zero) (Nat.mul d k)) =
         Nat.add (Nat.add (Nat.mul c k) (Nat.mul d Nat.zero))
                 (Nat.add (Nat.mul a Nat.zero) (Nat.mul b k)) at h_sound
  rw [Nat.mul_zero, Nat.mul_zero, Nat.mul_zero, Nat.mul_zero,
      Nat.add_zero, Nat.add_zero, Nat.zero_add, Nat.zero_add] at h_sound
  rw [← Nat.add_mul a d k, ← Nat.add_mul c b k] at h_sound
  have h_canc : Nat.add a d = Nat.add c b := Nat.mul_right_cancel hk h_sound
  apply Quotient.sound
  exact h_canc

theorem mul_cancel_ofNat {x y : Int} {k : Nat} (hk : k ≠ Nat.zero)
    (h : mul x (ofNat k) = mul y (ofNat k)) : x = y := by
  induction x using Quotient.inductionOn with
  | h p1 =>
    induction y using Quotient.inductionOn with
    | h p2 =>
      rcases p1 with ⟨a, b⟩
      rcases p2 with ⟨c, d⟩
      exact mul_cancel_ofNat_pre a b c d k hk h

theorem mul_cancel_right {x y z : Int} (hz : z ≠ zero) (h : mul x z = mul y z) : x = y := by
  rcases int_cases z with rfl | ⟨k, hk, rfl⟩ | ⟨k, hk, rfl⟩
  · exact absurd rfl hz
  · exact mul_cancel_ofNat hk h
  · rw [mul_neg, mul_neg] at h
    have h2 : mul x (ofNat k) = mul y (ofNat k) := neg_inj h
    exact mul_cancel_ofNat hk h2

theorem mul_cancel_left {x y z : Int} (hz : z ≠ zero) (h : mul z x = mul z y) : x = y := by
  rw [mul_comm z x, mul_comm z y] at h
  exact mul_cancel_right hz h

theorem mul_ne_zero {x y : Int} (hx : x ≠ zero) (hy : y ≠ zero) : mul x y ≠ zero := by
  intro h
  have h_eq : mul x y = mul x zero := by rw [h, mul_zero]
  have hy_zero : y = zero := mul_cancel_left hx h_eq
  exact hy hy_zero

end Int

end Foundations.PeanoN
