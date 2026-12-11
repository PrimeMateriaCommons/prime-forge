import Foundations.PeanoN.Finset.Basic

/-!
# Finset Foundations: Bind and Lattice Extremum Operations

Constructs monadic binding and fold-based extrema over finite sets:
- `Finset.bind : Finset α → (α → Finset β) → Finset β`
- `Finset.sup : Finset α → (α → Nat) → Nat`
- `Finset.inf : Finset α → Nat → (α → Nat) → Nat`
- Definitional identities on the empty set

Satisfies **Phase P5** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Finset

variable {α β : Type}

/-- Monadic bind for finite sets: unions `f x` across all elements `x ∈ s`. -/
def bind [DecidableEq β] (s : Finset α) (f : α → Finset β) : Finset β :=
  s.toList.foldl (fun acc x => (f x).toList.foldl (fun inner y => inner.insert y) acc) (empty : Finset β)

/-- Supremum / maximum over a finite set for natural-valued functions (defaults to 0 on empty set). -/
def sup (s : Finset α) (f : α → _root_.Nat) : _root_.Nat :=
  s.toList.foldl (fun acc x => max acc (f x)) 0

/-- Infimum / minimum over a finite set for natural-valued functions with fallback default. -/
def inf (s : Finset α) (default : _root_.Nat) (f : α → _root_.Nat) : _root_.Nat :=
  s.toList.foldl (fun acc x => min acc (f x)) default

/-- Binding over the empty set produces the empty set. -/
theorem bind_empty [DecidableEq β] (f : α → Finset β) :
    bind (empty : Finset α) f = (empty : Finset β) := rfl

/-- Supremum over the empty set evaluates to zero. -/
theorem sup_empty (f : α → _root_.Nat) :
    sup (empty : Finset α) f = 0 := rfl

end Finset

end Foundations.PeanoN
