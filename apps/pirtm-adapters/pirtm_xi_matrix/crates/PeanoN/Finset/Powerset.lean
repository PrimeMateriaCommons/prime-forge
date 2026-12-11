import Foundations.PeanoN.Finset.Basic
import Foundations.PeanoN.Finset.Induction

/-!
# Finset Foundations: Powerset Construction and Combinatorics

Constructs the powerset of a finite set and proves its cardinality theorem:
- `sublists : List α → List (List α)`
- `nodup_sublists : l.Nodup → (sublists l).Nodup`
- `powerset : Finset α → Finset (List α)`
- `powersetLen : Nat → Finset α → List (List α)`
- **Gate P5 Acceptance Theorem**: `Finset.card_powerset : card (powerset s) = 2 ^ card s`

Satisfies **Gate P5** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Finset

variable {α : Type}

/-- Generates all sublists of a list in order. -/
def sublists : List α → List (List α)
  | [] => [[]]
  | x :: xs =>
    let rest := sublists xs
    rest ++ rest.map (fun ys => x :: ys)

/-- The number of sublists of a list of length `n` is `2^n`. -/
theorem length_sublists (l : List α) :
    (sublists l).length = 2 ^ l.length := by
  induction l with
  | nil => rfl
  | cons x xs ih =>
    dsimp [sublists]
    rw [List.length_append, List.length_map, ih]
    rw [Nat.pow_succ]
    omega

/-- Mapping an injective function preserves pairwise inequality (`List.Nodup`). -/
theorem pairwise_map {β : Type} (f : α → β) (l : List α)
    (hf : ∀ a1 a2, a1 ≠ a2 → f a1 ≠ f a2)
    (hl : List.Pairwise (fun x y => x ≠ y) l) :
    List.Pairwise (fun x y => x ≠ y) (l.map f) := by
  induction l with
  | nil => exact List.Pairwise.nil
  | cons x xs ih =>
    cases hl with
    | cons hx hxs =>
      dsimp [List.map]
      apply List.Pairwise.cons
      · intro b hb
        rw [List.mem_map] at hb
        rcases hb with ⟨a, ha, rfl⟩
        exact hf x a (hx a ha)
      · exact ih hxs

/-- Concatenation of two nodup lists that are mutually disjoint is nodup. -/
theorem pairwise_append {l1 l2 : List α}
    (h1 : List.Pairwise (fun x y => x ≠ y) l1)
    (h2 : List.Pairwise (fun x y => x ≠ y) l2)
    (hd : ∀ a ∈ l1, ∀ b ∈ l2, a ≠ b) :
    List.Pairwise (fun x y => x ≠ y) (l1 ++ l2) := by
  induction l1 with
  | nil => exact h2
  | cons x xs ih =>
    cases h1 with
    | cons hx hxs =>
      dsimp [List.append]
      apply List.Pairwise.cons
      · intro b hb
        rw [List.mem_append] at hb
        cases hb with
        | inl hb1 => exact hx b hb1
        | inr hb2 => exact hd x List.mem_cons_self b hb2
      · exact ih hxs (fun a ha b hb => hd a (List.mem_cons_of_mem x ha) b hb)

/-- Any element of a generated sublist belongs to the original list. -/
theorem mem_of_mem_sublists {l : List α} {ys : List α} {a : α}
    (hys : ys ∈ sublists l) (ha : a ∈ ys) : a ∈ l := by
  induction l generalizing ys with
  | nil =>
    dsimp [sublists] at hys
    cases hys with
    | head => cases ha
    | tail _ h => cases h
  | cons x xs ih =>
    dsimp [sublists] at hys
    rw [List.mem_append] at hys
    cases hys with
    | inl h_in_rest =>
      right
      exact ih h_in_rest ha
    | inr h_in_map =>
      rw [List.mem_map] at h_in_map
      rcases h_in_map with ⟨zs, hzs, rfl⟩
      cases ha with
      | head => left
      | tail _ ha_zs =>
        right
        exact ih hzs ha_zs

/-- The sublists of a list with no duplicates contain no duplicate sublists. -/
theorem nodup_sublists {l : List α} (hl : l.Nodup) : (sublists l).Nodup := by
  induction l with
  | nil =>
    dsimp [sublists]
    apply List.Pairwise.cons
    · intro b hb
      cases hb
    · exact List.Pairwise.nil
  | cons x xs ih =>
    cases hl with
    | cons hx hxs =>
      have ih_nodup := ih hxs
      dsimp [sublists]
      apply pairwise_append ih_nodup
      · apply pairwise_map (fun ys => x :: ys) (sublists xs)
        · intro a1 a2 h_neq h_eq
          injection h_eq with _ h_tail
          exact h_neq h_tail
        · exact ih_nodup
      · intro a ha b hb
        rw [List.mem_map] at hb
        rcases hb with ⟨zs, hzs, rfl⟩
        intro h_eq
        have hx_in_x_zs : x ∈ x :: zs := List.mem_cons_self
        have hx_in_a : x ∈ a := by rw [h_eq]; exact hx_in_x_zs
        have hx_in_xs : x ∈ xs := mem_of_mem_sublists ha hx_in_a
        exact hx x hx_in_xs rfl

/-- The powerset of a finite set `s`: all sub-finsets represented as distinct lists. -/
def powerset (s : Finset α) : Finset (List α) :=
  ⟨sublists s.toList, nodup_sublists s.nodup⟩

/-- **Gate P5 Acceptance Theorem**: The cardinality of the powerset of `s` is `2^(card s)`.
    Satisfies `ADR-PEANO-001` acceptance gate P5. -/
theorem card_powerset (s : Finset α) : card (powerset s) = 2 ^ card s :=
  length_sublists s.toList

/-- Sublists of a fixed length `k` (combinations). -/
def sublistsLen : _root_.Nat → List α → List (List α)
  | 0, _ => [[]]
  | _ + 1, [] => []
  | k + 1, x :: xs =>
    (sublistsLen (k + 1) xs) ++ ((sublistsLen k xs).map (fun ys => x :: ys))

/-- Fixed-size powerset: all sublists of size `k`. -/
def powersetLen (k : _root_.Nat) (s : Finset α) : List (List α) :=
  sublistsLen k s.toList

end Finset

end Foundations.PeanoN
