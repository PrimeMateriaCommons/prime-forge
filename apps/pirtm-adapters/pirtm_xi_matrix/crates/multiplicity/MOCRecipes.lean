/-
  # MOC Recipes and Anti-Coincidence Gating (ADR-0172 M6)

  Multiplicity Operator Calculus (MOC) toolkit, from
  `docs/adr/Practical Recipes for Rhythm, Scheduling, and Haptic Systems.md`.

  This module formalizes:

  * **Prime families** (`p ∈ {2, 3, 5, 7}`): binary microstructure, ternary phrasing
    spine, quinary ornament, heptadic drift.
  * **Noncommutative operator words** `N = ∏_{p | n} Ô(p)`: an operator word is a
    left-to-right composition of prime-indexed endomorphisms of a finite state space;
    the order of the factors is observable (`moc_noncommutativity`).
  * **Anti-coincidence gating** `(1 - [d | t]) A_p^r`: a lower-priority ornamental event
    is multiplied by `1 - [d | t]`, which vanishes on every tick `t` divisible by the
    protected divisor `d` (`antiCoincidence_zero_of_dvd`).

  All reasoning is in exact integers; no floating point is used.
-/
import Multiplicity.CoreOperator

namespace Multiplicity

/-! ## Prime families

The four foundational primes and their semantic roles in the MOC toolkit. -/

/-- The MOC prime families, each carrying a distinct rhythmic/structural semantic role. -/
inductive PrimeFamily where
  /-- `p = 2`: binary microstructure (micro-timing, pulse subdivision, on/off-beat feel). -/
  | microstructure
  /-- `p = 3`: ternary phrasing spine (macro/meso phrasing, primary cadence). -/
  | phrasing
  /-- `p = 5`: quinary ornament (sparse independent ornamentation). -/
  | ornament
  /-- `p = 7`: heptadic drift (incommensurate overlay, slow perceptual drift). -/
  | heptadic
deriving DecidableEq, Repr

/-- The prime number indexing a family. -/
def PrimeFamily.prime : PrimeFamily → Nat
  | microstructure => 2
  | phrasing => 3
  | ornament => 5
  | heptadic => 7

/-- Every MOC family is indexed by one of the four foundational primes. -/
theorem primeFamily_values (f : PrimeFamily) :
    PrimeFamily.prime f = 2 ∨ PrimeFamily.prime f = 3 ∨
    PrimeFamily.prime f = 5 ∨ PrimeFamily.prime f = 7 := by
  cases f <;> simp [PrimeFamily.prime]

/-- Distinct families carry distinct primes. -/
theorem primeFamily_injective : Function.Injective PrimeFamily.prime := by
  intro a b h
  cases a <;> cases b <;> simp [PrimeFamily.prime] at h ⊢

/-! ## Noncommutative operator words

An operator word is a finite, ordered composition of endomorphisms of the finite state
space `V = Bool → Int`. The MOC toolkit is noncommutative: the order of composition is
observable, which is what lets a designer control the aesthetic "feel" of a pattern
independently of its prime factors. -/

/-- A two-slot state space: binary micro-timing over an on/off-beat pair. -/
abbrev V : Type := Bool → Int

/-- Composition of endomorphisms: `comp f g v = f (g v)`. -/
def comp (f g : V → V) : V → V := fun v => f (g v)

/-- The binary off-beat swap operator `W(0 1)_2`. -/
def swap01 : V → V := fun v => fun b => v (!b)

/-- A binary accent vector with a descending tier hierarchy (off-beat heavier than on-beat). -/
def accent : V := fun b => if b then 3 else 2

/-- The diagonal scaling (accent) operator `scale s v b = s b * v b`. -/
def scale (s : V) : V → V := fun v => fun b => s b * v b

/-- The constant-one state, used as a witness. -/
def oneV : V := fun _ => 1

/-- **Operator word** `N = ∏_{p | n} Ô(p)`: a left-to-right composition of prime-indexed
operators, accumulated by folding the operator list into the state. -/
def word (ops : List (V → V)) (v : V) : V :=
  ops.foldl (fun acc f => f acc) v

/-- The empty word is the identity. -/
theorem word_nil (v : V) : word [] v = v := rfl

/-- A word with head `f` applies `f` first, then the tail. -/
theorem word_cons (f : V → V) (fs : List (V → V)) (v : V) :
    word (f :: fs) v = word fs (f v) := rfl

/-- Operator words compose by list concatenation (functoriality of the word fold). -/
theorem word_append (fs gs : List (V → V)) (v : V) :
    word (fs ++ gs) v = word gs (word fs v) := by
  simp [word, List.foldl_append]

/-- **Noncommutativity of the MOC calculus.** The binary swap and the ternary/accent
scaling do not commute on `V = Bool → Int`: applying the swap before the accent differs
from applying the accent before the swap. This is the formal content of "the order in
which operators are applied changes the outcome". -/
theorem moc_noncommutativity :
    comp swap01 (scale accent) ≠ comp (scale accent) swap01 := by
  intro h
  have h0 : (comp swap01 (scale accent)) oneV false
          = (comp (scale accent) swap01) oneV false := by
    rw [h]
  simp [comp, swap01, scale, accent, oneV] at h0

/-- The noncommutativity witness is observable at the on-beat slot: the composed word
yields accent weight `3` in one order and `2` in the other. -/
theorem moc_noncommutativity_witness :
    (comp swap01 (scale accent)) oneV false = 3 ∧
    (comp (scale accent) swap01) oneV false = 2 := by
  constructor <;> simp [comp, swap01, scale, accent, oneV]

/-! ## Anti-coincidence gating

The multiplicative gate `(1 - [d | t])` zeroes a lower-priority ornamental event on every
tick `t` protected by the divisor `d`, guaranteeing zero overlap with primary structural
beats. -/

/-- The Iverson bracket `[d | t]` as an integer indicator. -/
def divIndicator (d t : Nat) : Int :=
  if d ∣ t then 1 else 0

/-- A tier-power accent tick `A_p^r t = [p^r | t]`. -/
def accentTick (p r t : Nat) : Int :=
  divIndicator (p ^ r) t

/-- The anti-coincidence gate applied to a weight `w` at tick `t` with protected divisor `d`. -/
def antiCoincidence (d t : Nat) (w : Int) : Int :=
  (1 - divIndicator d t) * w

/-- **Anti-coincidence theorem.** `(1 - [d | t]) A_p^r = 0` whenever `d | t`: the gated
event never fires on a protected divisor tick. -/
theorem antiCoincidence_zero_of_dvd (d t : Nat) (w : Int) (h : d ∣ t) :
    antiCoincidence d t w = 0 := by
  simp [antiCoincidence, divIndicator, h]

/-- Specialization used by the scheduling/haptics recipe: a `p = 5` ornament gated by the
protected `p = 3` phrasing tier vanishes on every ternary tick. -/
theorem ornament_gated_by_phrasing (t : Nat) (w : Int) (h : 3 ∣ t) :
    antiCoincidence 3 t w = 0 :=
  antiCoincidence_zero_of_dvd 3 t w h

/-- Off a protected tick the gate is transparent: `(1 - [d | t]) w = w` when `¬ d | t`. -/
theorem antiCoincidence_of_not_dvd (d t : Nat) (w : Int) (h : ¬ d ∣ t) :
    antiCoincidence d t w = w := by
  simp [antiCoincidence, divIndicator, h]

/-- The gate takes only the values `0` and `w`: it is either closed or transparent. -/
theorem antiCoincidence_cases (d t : Nat) (w : Int) :
    antiCoincidence d t w = 0 ∨ antiCoincidence d t w = w := by
  by_cases h : d ∣ t
  · exact Or.inl (antiCoincidence_zero_of_dvd d t w h)
  · exact Or.inr (antiCoincidence_of_not_dvd d t w h)

end Multiplicity
