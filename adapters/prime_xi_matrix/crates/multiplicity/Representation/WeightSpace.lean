/-!
# Multiplicity.Representation.WeightSpace

Formalization of Cartan weight lattices, positive root cones, and highest-weight
capacity cap semantics for Verma and irreducible Lie algebra representations (ADR-0181).

Zero-mathlib, zero-`sorry` implementation.
-/

namespace Multiplicity.Representation

/-- Simple roots for $\mathfrak{sl}_3$: $\Pi = \{\alpha_1, \alpha_2\}$. -/
inductive SimpleRoot where
  | alpha1 : SimpleRoot
  | alpha2 : SimpleRoot
  deriving DecidableEq, Repr

/-- Positive root cone $Q^+ = \mathbb{Z}_{\ge 0}\alpha_1 \oplus \mathbb{Z}_{\ge 0}\alpha_2$.
    Represents an accumulated lowering deficit from the highest weight. -/
structure RootDeficit where
  n1 : Nat
  n2 : Nat
  deriving DecidableEq, Repr

namespace RootDeficit

/-- Zero deficit (corresponds to the highest-weight vector itself). -/
def zero : RootDeficit :=
  ⟨0, 0⟩

instance : Zero RootDeficit where
  zero := zero

/-- Addition of root deficits corresponds to sequential root lowering. -/
def add (a b : RootDeficit) : RootDeficit :=
  ⟨a.n1 + b.n1, a.n2 + b.n2⟩

instance : Add RootDeficit where
  add := add

/-- Combinatorial height of a root deficit: $\operatorname{ht}(n_1\alpha_1 + n_2\alpha_2) = n_1 + n_2$. -/
def height (d : RootDeficit) : Nat :=
  d.n1 + d.n2

/-- Height is strictly additive under deficit composition. -/
theorem height_add (a b : RootDeficit) :
    (a + b).height = a.height + b.height := by
  change (a.n1 + b.n1) + (a.n2 + b.n2) = (a.n1 + a.n2) + (b.n1 + b.n2)
  omega

/-- Height of zero deficit is zero. -/
theorem height_zero : (0 : RootDeficit).height = 0 := by
  rfl

/-- Height is positive for any non-zero deficit. -/
theorem height_pos_of_ne_zero {d : RootDeficit} (h : d ≠ 0) : d.height > 0 := by
  cases d with
  | mk n1 n2 =>
    change n1 + n2 > 0
    cases n1 with
    | zero =>
      cases n2 with
      | zero =>
        have hz : ({ n1 := 0, n2 := 0 } : RootDeficit) = 0 := rfl
        exact False.elim (h hz)
      | succ k => omega
    | succ k => omega

end RootDeficit

/-- Weight vector $\mu = (m_1, m_2, m_3) \in \mathbb{Z}^3$ in the Cartan weight space. -/
structure Weight where
  m1 : Int
  m2 : Int
  m3 : Int
  deriving DecidableEq, Repr

namespace Weight

/-- Weight subtraction: $\lambda - \mu$. -/
def sub (a b : Weight) : Weight :=
  ⟨a.m1 - b.m1, a.m2 - b.m2, a.m3 - b.m3⟩

instance : Sub Weight where
  sub := sub

/-- Weight addition: $\mu + \nu$. -/
def add (a b : Weight) : Weight :=
  ⟨a.m1 + b.m1, a.m2 + b.m2, a.m3 + b.m3⟩

instance : Add Weight where
  add := add

/-- Embedding of a root deficit into the weight space:
    $\alpha_1 = (1, -1, 0)$ and $\alpha_2 = (0, 1, -1)$. -/
def toWeight (d : RootDeficit) : Weight :=
  ⟨(d.n1 : Int), (d.n2 : Int) - (d.n1 : Int), - (d.n2 : Int)⟩

/-- Applying a lowering deficit $\delta \in Q^+$ to a weight $\lambda$ yields $\lambda - \delta$. -/
def applyDeficit (lambda : Weight) (d : RootDeficit) : Weight :=
  ⟨lambda.m1 - (d.n1 : Int), lambda.m2 - (d.n2 : Int) + (d.n1 : Int), lambda.m3 + (d.n2 : Int)⟩

/-- Partial order on weights: $\mu \le \lambda \iff \exists \delta \in Q^+, \lambda - \mu = \operatorname{toWeight}(\delta)$. -/
def le (mu lambda : Weight) : Prop :=
  ∃ d : RootDeficit, lambda.m1 - mu.m1 = (d.n1 : Int) ∧
                     lambda.m3 + (d.n2 : Int) = mu.m3 ∧
                     lambda.m2 - (d.n2 : Int) + (d.n1 : Int) = mu.m2

/-- Reflexivity of weight partial order: $\mu \le \mu$. -/
theorem le_refl (w : Weight) : le w w := by
  refine ⟨⟨0, 0⟩, ?_⟩
  dsimp
  omega

/-- Transitivity of weight partial order: $\nu \le \mu \land \mu \le \lambda \implies \nu \le \lambda$. -/
theorem le_trans {nu mu lambda : Weight} (h1 : le nu mu) (h2 : le mu lambda) : le nu lambda := by
  rcases h1 with ⟨d1, hd1_1, hd1_3, hd1_2⟩
  rcases h2 with ⟨d2, hd2_1, hd2_3, hd2_2⟩
  refine ⟨⟨d1.n1 + d2.n1, d1.n2 + d2.n2⟩, ?_⟩
  dsimp
  omega

/-- Antisymmetry of weight partial order: $\mu \le \lambda \land \lambda \le \mu \implies \mu = \lambda$. -/
theorem le_antisymm {mu lambda : Weight} (h1 : le mu lambda) (h2 : le lambda mu) : mu = lambda := by
  rcases h1 with ⟨d1, hd1_1, hd1_3, hd1_2⟩
  rcases h2 with ⟨d2, hd2_1, hd2_3, hd2_2⟩
  cases mu with
  | mk m1 m2 m3 =>
    cases lambda with
    | mk l1 l2 l3 =>
      dsimp at hd1_1 hd1_2 hd1_3 hd2_1 hd2_2 hd2_3
      have h_n1 : (d1.n1 : Int) = 0 := by omega
      have h_n2 : (d1.n2 : Int) = 0 := by omega
      have h_m1 : m1 = l1 := by omega
      have h_m2 : m2 = l2 := by omega
      have h_m3 : m3 = l3 := by omega
      subst h_m1 h_m2 h_m3
      rfl

/-- Highest weight capacity cap: $\lambda$ acts as an upper bound for all reachable weights.
    Any weight $\mu$ reached by root lowering satisfies $\mu \le \lambda$. -/
theorem applyDeficit_le (lambda : Weight) (d : RootDeficit) :
    le (applyDeficit lambda d) lambda := by
  refine ⟨d, ?_⟩
  dsimp [applyDeficit]
  omega

/-- Over-cap weights are strictly refuted: no excitation can increase weight beyond $\lambda$. -/
theorem over_cap_refuted (lambda : Weight) (d : RootDeficit) (h : d.n1 > 0 ∨ d.n2 > 0) :
    applyDeficit lambda d ≠ lambda := by
  intro h_eq
  cases lambda with
  | mk m1 m2 m3 =>
    have h_inj : (⟨m1 - (d.n1 : Int), m2 - (d.n2 : Int) + (d.n1 : Int), m3 + (d.n2 : Int)⟩ : Weight) = ⟨m1, m2, m3⟩ := h_eq
    injection h_inj with h1 h2 h3
    rcases h with hn1 | hn2
    · omega
    · omega

end Weight

end Multiplicity.Representation
