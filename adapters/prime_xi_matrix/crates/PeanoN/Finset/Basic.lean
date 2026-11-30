/-!
# Finset Foundations: Constructive Finite Sets

Constructs finite sets as lists without duplicate elements:
- `structure Finset (α : Type)`
- `toList`, `nodup`
- `card : Finset α → Nat`
- `empty`, `singleton`, `insert`
- `mem`, `subset`
- Extensionality and foundational lemmas

Satisfies **Phase P5** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

/-- A constructive finite set over type `α`, represented by a list without duplicate elements. -/
structure Finset (α : Type) where
  toList : List α
  nodup : toList.Nodup

namespace Finset

variable {α : Type}

/-- Membership in a finite set: `a ∈ s` iff `a` is in `s.toList`. -/
def mem (a : α) (s : Finset α) : Prop := a ∈ s.toList

instance : Membership α (Finset α) := ⟨fun s a => a ∈ s.toList⟩

instance [DecidableEq α] (a : α) (s : Finset α) : Decidable (a ∈ s) :=
  inferInstanceAs (Decidable (a ∈ s.toList))

/-- The cardinality of a finite set (number of distinct elements). -/
def card (s : Finset α) : _root_.Nat := s.toList.length

/-- The empty finite set: `∅`. -/
def empty : Finset α := ⟨[], List.Pairwise.nil⟩

instance : EmptyCollection (Finset α) := ⟨empty⟩

/-- Singleton finite set containing a single element `a`: `{a}`. -/
def singleton (a : α) : Finset α :=
  ⟨[a], List.Pairwise.cons (fun _ h => by cases h) List.Pairwise.nil⟩

/-- Insert an element into a finite set with decidable equality. -/
def insert [DecidableEq α] (a : α) (s : Finset α) : Finset α :=
  if h : a ∈ s then s
  else
    ⟨a :: s.toList, List.Pairwise.cons (fun a' ha' heq => by
      subst heq
      exact h ha'
    ) s.nodup⟩

/-- Subset relation: `s ⊆ t` iff every element of `s` is in `t`. -/
def subset (s t : Finset α) : Prop := ∀ ⦃a : α⦄, a ∈ s → a ∈ t

instance : HasSubset (Finset α) := ⟨subset⟩

/-! ### Foundational Theorems -/

/-- Extensionality from identical underlying lists. -/
theorem ext_toList {s t : Finset α} (h : s.toList = t.toList) : s = t := by
  cases s; cases t
  congr

/-- Cardinality of the empty set is zero. -/
@[simp] theorem card_empty : card (empty : Finset α) = 0 := rfl

/-- Cardinality of a singleton set is one. -/
@[simp] theorem card_singleton (a : α) : card (singleton a) = 1 := rfl

/-- Empty set contains no elements. -/
@[simp] theorem not_mem_empty (a : α) : ¬ (a ∈ (empty : Finset α)) := by
  intro (h : a ∈ [])
  cases h

/-- Every element is in its own singleton set. -/
@[simp] theorem mem_singleton_self (a : α) : a ∈ singleton a := by
  show a ∈ [a]
  exact List.mem_cons_self

/-- Subset reflexivity: `s ⊆ s`. -/
theorem subset_refl (s : Finset α) : s ⊆ s :=
  fun _ h => h

/-- Subset transitivity: `s ⊆ t → t ⊆ u → s ⊆ u`. -/
theorem subset_trans {s t u : Finset α} (hst : s ⊆ t) (htu : t ⊆ u) : s ⊆ u :=
  fun _ ha => htu (hst ha)

/-- The empty set is a subset of any finite set: `∅ ⊆ s`. -/
theorem empty_subset (s : Finset α) : (empty : Finset α) ⊆ s :=
  fun a ha => False.elim (not_mem_empty a ha)

end Finset

end Foundations.PeanoN
