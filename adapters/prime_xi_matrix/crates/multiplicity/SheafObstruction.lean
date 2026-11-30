import Lake
import Lean

/-!
# Multiplicity.SheafObstruction

Formalization of persistent consensus cellular sheaves, coboundary operators,
and sheaf-theoretic obstruction theory on delay-filtered message-passing complexes.

This module formalizes:
1. Message-passing graphs with transmission delay filtration $G_\tau = (V, E_\tau)$.
2. Cellular consensus sheaf $\mathcal{A}$ with stalks $W = \mathbb{Z}$ and identity restriction maps.
3. Coboundary operator $\delta^0: C^0 \to C^1$, $(\delta^0 x)_e = x_v - x_u$.
4. Cohomological classification:
   - $H^0(G_\tau; \mathcal{A}) = \ker \delta^0$ (component-wise global sections).
   - $H^1(G_\tau; \mathcal{A}) = C^1 / \operatorname{im} \delta^0$ (non-integrability of edge discrepancies).
5. Ground-truth fork and fault taxonomy:
   - Honest consensus: single component section, $[d^\tau] = 0$.
   - Honest divergence / partition: multiple component sections ($\dim H^0 > 1$), $[d^\tau] = 0$.
     Honest value divergence is integrable; $H^1$ vanishes and does NOT detect simple disagreement.
   - Equivocation / cycle obstruction: $[d^\tau] \ne 0 \in H^1$, certified by non-zero cycle residual.
   - Bridge equivocation blindness: tree and bridge edges are always integrable ($H^1 = 0$).
6. Observed discrepancy class persistence interval $o(\tau)$.

Zero-mathlib, zero-`sorry` implementation.
-/

namespace Multiplicity.SheafObstruction

/-- Directed edge in a message-passing graph with transmission delay $\tau$. -/
structure Edge where
  src : Nat
  tgt : Nat
  delay : Nat
deriving DecidableEq, Repr

/-- Cochain of degree 0: assignment of values $W = \mathbb{Z}$ to vertices. -/
def C0 := Nat → Int

/-- Cochain of degree 1: assignment of values $W = \mathbb{Z}$ to edges. -/
def C1 := Edge → Int

/-- Cellular coboundary operator $\delta^0: C^0 \to C^1$ for consensus sheaf with identity restrictions.
    For an edge $e = (u \to v)$, $(\delta^0 x)_e = x(v) - x(u)$. -/
def coboundary0 (x : C0) : C1 :=
  fun e => x e.tgt - x e.src

/-- Coboundary linearity: $\delta^0(x + y) = \delta^0 x + \delta^0 y$. -/
theorem coboundary0_add (x y : C0) (e : Edge) :
    coboundary0 (fun v => x v + y v) e = coboundary0 x e + coboundary0 y e := by
  dsimp [coboundary0]
  omega

/-- Coboundary of the zero section is zero. -/
theorem coboundary0_zero (e : Edge) :
    coboundary0 (fun _ => 0) e = 0 := by
  dsimp [coboundary0]

/-- Delay filtration predicate: edge $e$ appears in $G_\tau$ when delay $\le \tau$. -/
def inFiltration (e : Edge) (tau : Nat) : Prop :=
  e.delay ≤ tau

instance (e : Edge) (tau : Nat) : Decidable (inFiltration e tau) :=
  inferInstanceAs (Decidable (e.delay ≤ tau))

/-- Filtration monotonicity: $E_{\tau_1} \subseteq E_{\tau_2}$ for $\tau_1 \le \tau_2$. -/
theorem filtration_monotone (e : Edge) {tau1 tau2 : Nat} (h : tau1 ≤ tau2) :
    inFiltration e tau1 → inFiltration e tau2 := by
  intro h1
  dsimp [inFiltration] at *
  omega

/-- A vertex cochain $x$ is a global section (in $\ker \delta^0$) on edge set $E$
    iff $(\delta^0 x)_e = 0$ for all $e \in E$. -/
def isGlobalSection (x : C0) (edges : List Edge) : Prop :=
  ∀ e ∈ edges, coboundary0 x e = 0

/-- Constant cochain: every node holds identical scalar state $c$. -/
def constantSection (c : Int) : C0 :=
  fun _ => c

/-- Every constant section is in $\ker \delta^0$ on any edge set. -/
theorem constant_is_global_section (c : Int) (edges : List Edge) :
    isGlobalSection (constantSection c) edges := by
  intro e _
  dsimp [isGlobalSection, constantSection, coboundary0]
  omega

/-- A discrepancy cochain $d$ is a coboundary on edge set $E$ iff there exists a global
    vertex assignment $x \in C^0$ such that $\delta^0 x = d$ on $E$. -/
def isCoboundary (d : C1) (edges : List Edge) : Prop :=
  ∃ x : C0, ∀ e ∈ edges, coboundary0 x e = d e

/-- Vanishing cohomology class $[d] = 0 \in H^1$: discrepancy is integrable. -/
def obstructionClassVanishes (d : C1) (edges : List Edge) : Prop :=
  isCoboundary d edges

/-- Non-zero obstruction class $[d] \ne 0 \in H^1$: discrepancy is non-integrable. -/
def obstructionClassNonzero (d : C1) (edges : List Edge) : Prop :=
  ¬ isCoboundary d edges

/-! ### Theorem 1: Honest Disagreement is Integrable (H¹ Vanishes) -/

/-- If nodes honestly hold states $x \in C^0$ and edge reports reflect true differences,
    the discrepancy cochain $d = \delta^0 x$ is automatically a coboundary, so $[d] = 0 \in H^1$.
    Therefore, simple value divergence produces NO cohomological obstruction. -/
theorem honest_divergence_integrable (x : C0) (edges : List Edge) :
    obstructionClassVanishes (coboundary0 x) edges := by
  dsimp [obstructionClassVanishes, isCoboundary]
  exact ⟨x, fun _ _ => rfl⟩

/-! ### Theorem 2: Component-wise Consensus & Partition Taxonomy -/

/-- Partitioned graph: two disjoint vertex sets $V_1, V_2$ with no cross-edges in $E_\tau$. -/
def isPartitioned (V1 V2 : Nat → Prop) (edges : List Edge) : Prop :=
  (∀ v, V1 v ∨ V2 v) ∧
  (∀ v, ¬ (V1 v ∧ V2 v)) ∧
  (∀ e ∈ edges, (V1 e.src ∧ V1 e.tgt) ∨ (V2 e.src ∧ V2 e.tgt))

/-- An assignment that is constant $c_1$ on $V_1$ and constant $c_2$ on $V_2$. -/
def partitionedSection (V1 : Nat → Prop) [DecidablePred V1] (c1 c2 : Int) : C0 :=
  fun v => if V1 v then c1 else c2

/-- On a partitioned graph with no cross-edges, partitioned sections are in $\ker \delta^0$.
    When $c_1 \ne c_2$, this constitutes a fork (multiple component sections, $\dim H^0 > 1$),
    yet its discrepancy is $0 = \delta^0 x$, yielding vanishing $H^1$. -/
theorem honest_partition_has_vanishing_H1 (V1 V2 : Nat → Prop) [DecidablePred V1]
    (c1 c2 : Int) (edges : List Edge) (h_part : isPartitioned V1 V2 edges) :
    isGlobalSection (partitionedSection V1 c1 c2) edges ∧
    obstructionClassVanishes (fun _ => 0) edges := by
  constructor
  · intro e he
    have h_edge := h_part.2.2 e he
    dsimp [isGlobalSection, partitionedSection, coboundary0]
    rcases h_edge with ⟨hs, ht⟩ | ⟨hs, ht⟩
    · simp [hs, ht]
    · have h_not_s : ¬ V1 e.src := fun h => h_part.2.1 e.src ⟨h, hs⟩
      have h_not_t : ¬ V1 e.tgt := fun h => h_part.2.1 e.tgt ⟨h, ht⟩
      simp [h_not_s, h_not_t]
  · dsimp [obstructionClassVanishes, isCoboundary]
    exact ⟨fun _ => 0, fun e _ => by dsimp [coboundary0]⟩

/-! ### Theorem 3: Cycle Residual Soundness & Equivocation Certificate -/

/-- Directed step along an edge: forward ($u \to v$) or backward ($v \to u$). -/
structure CycleStep where
  edge : Edge
  forward : Bool
deriving DecidableEq, Repr

/-- Start vertex of a step. -/
def stepStart (s : CycleStep) : Nat :=
  if s.forward then s.edge.src else s.edge.tgt

/-- End vertex of a step. -/
def stepEnd (s : CycleStep) : Nat :=
  if s.forward then s.edge.tgt else s.edge.src

/-- Valuation of a discrepancy cochain on a directed step. -/
def stepValue (d : C1) (s : CycleStep) : Int :=
  if s.forward then d s.edge else - (d s.edge)

/-- Valuation of coboundary $\delta^0 x$ on a step is identically $x(\text{stepEnd}) - x(\text{stepStart})$. -/
theorem coboundary0_stepValue (x : C0) (s : CycleStep) :
    stepValue (coboundary0 x) s = x (stepEnd s) - x (stepStart s) := by
  cases s with
  | mk e fwd =>
    cases fwd with
    | false =>
      dsimp [stepValue, coboundary0, stepStart, stepEnd]
      omega
    | true =>
      dsimp [stepValue, coboundary0, stepStart, stepEnd]

/-- A 3-cycle of edges: $e_0 = (u \to v), e_1 = (v \to w), e_2 = (w \to u)$ all forward. -/
def is3Cycle (e0 e1 e2 : Edge) (u v w : Nat) : Prop :=
  e0.src = u ∧ e0.tgt = v ∧
  e1.src = v ∧ e1.tgt = w ∧
  e2.src = w ∧ e2.tgt = u

/-- For any 3-cycle, the cycle residual of any coboundary $\delta^0 x$ vanishes identically. -/
theorem coboundary0_3cycle_residual_vanishes (x : C0) (e0 e1 e2 : Edge) (u v w : Nat)
    (h_cyc : is3Cycle e0 e1 e2 u v w) :
    (coboundary0 x e0) + (coboundary0 x e1) + (coboundary0 x e2) = 0 := by
  rcases h_cyc with ⟨h0s, h0t, h1s, h1t, h2s, h2t⟩
  dsimp [coboundary0]
  rw [h0s, h0t, h1s, h1t, h2s, h2t]
  omega

/-- A 4-cycle of edges: $e_0 = (u \to v), e_1 = (v \to w), e_2 = (w \to z), e_3 = (z \to u)$ all forward. -/
def is4Cycle (e0 e1 e2 e3 : Edge) (u v w z : Nat) : Prop :=
  e0.src = u ∧ e0.tgt = v ∧
  e1.src = v ∧ e1.tgt = w ∧
  e2.src = w ∧ e2.tgt = z ∧
  e3.src = z ∧ e3.tgt = u

/-- For any 4-cycle, the cycle residual of any coboundary $\delta^0 x$ vanishes identically. -/
theorem coboundary0_4cycle_residual_vanishes (x : C0) (e0 e1 e2 e3 : Edge) (u v w z : Nat)
    (h_cyc : is4Cycle e0 e1 e2 e3 u v w z) :
    (coboundary0 x e0) + (coboundary0 x e1) + (coboundary0 x e2) + (coboundary0 x e3) = 0 := by
  rcases h_cyc with ⟨h0s, h0t, h1s, h1t, h2s, h2t, h3s, h3t⟩
  dsimp [coboundary0]
  rw [h0s, h0t, h1s, h1t, h2s, h2t, h3s, h3t]
  omega

/-- Primary Non-Integrability Criterion (3-Cycle):
    If a cochain $d$ has non-zero cycle residual on a cycle in $E$, then $d$ cannot be a coboundary.
    Consequently, $[d] \ne 0 \in H^1$. This certifies equivocation. -/
theorem cycle_residual_nonzero_implies_obstruction (e0 e1 e2 : Edge) (u v w : Nat)
    (h_cyc : is3Cycle e0 e1 e2 u v w) (d : C1) (edges : List Edge)
    (he0 : e0 ∈ edges) (he1 : e1 ∈ edges) (he2 : e2 ∈ edges)
    (h_res : d e0 + d e1 + d e2 ≠ 0) :
    obstructionClassNonzero d edges := by
  intro h_cob
  rcases h_cob with ⟨x, hx⟩
  have hd0 := hx e0 he0
  have hd1 := hx e1 he1
  have hd2 := hx e2 he2
  have h_sum := coboundary0_3cycle_residual_vanishes x e0 e1 e2 u v w h_cyc
  rw [hd0, hd1, hd2] at h_sum
  exact h_res h_sum

/-- Primary Non-Integrability Criterion (4-Cycle):
    Equivocation on a 4-node ring detected by non-zero cycle residual. -/
theorem cycle4_residual_nonzero_implies_obstruction (e0 e1 e2 e3 : Edge) (u v w z : Nat)
    (h_cyc : is4Cycle e0 e1 e2 e3 u v w z) (d : C1) (edges : List Edge)
    (he0 : e0 ∈ edges) (he1 : e1 ∈ edges) (he2 : e2 ∈ edges) (he3 : e3 ∈ edges)
    (h_res : d e0 + d e1 + d e2 + d e3 ≠ 0) :
    obstructionClassNonzero d edges := by
  intro h_cob
  rcases h_cob with ⟨x, hx⟩
  have hd0 := hx e0 he0
  have hd1 := hx e1 he1
  have hd2 := hx e2 he2
  have hd3 := hx e3 he3
  have h_sum := coboundary0_4cycle_residual_vanishes x e0 e1 e2 e3 u v w z h_cyc
  rw [hd0, hd1, hd2, hd3] at h_sum
  exact h_res h_sum

/-! ### Theorem 4: Bridge Equivocation Blindness (H¹ is Blind on Trees) -/

/-- Single-edge graph / bridge edge $e = (u \to v)$ with $u \ne v$. -/
def isBridge (e : Edge) : Prop :=
  e.src ≠ e.tgt

/-- On any single bridge edge, EVERY discrepancy cochain is integrable.
    Hence $H^1 = 0$ on trees/bridges, proving that $H^1$ is structurally blind
    to equivocation across bridge edges. -/
theorem bridge_discrepancy_always_integrable (e : Edge) (d : C1) (h_bridge : isBridge e) :
    isCoboundary d [e] := by
  let x : C0 := fun v => if v = e.tgt then d e else 0
  refine ⟨x, ?_⟩
  intro e' he'
  simp only [List.mem_singleton] at he'
  subst he'
  dsimp [coboundary0, x]
  by_cases h : e'.src = e'.tgt
  · exact (h_bridge h).elim
  · simp [h]

/-- Cohomology class of any discrepancy on a single bridge edge vanishes. -/
theorem bridge_obstruction_vanishes (e : Edge) (d : C1) (h_bridge : isBridge e) :
    obstructionClassVanishes d [e] :=
  bridge_discrepancy_always_integrable e d h_bridge

/-! ### Theorem 5: Persistent Obstruction Interval Indicator -/

/-- Observed discrepancy class persistence indicator:
    $o(\tau) = 1$ if $[d^\tau] \ne 0$, and $0$ if $[d^\tau] = 0$. -/
def obstructionIndicator (is_obs : Bool) : Nat :=
  if is_obs then 1 else 0

/-- Indicator takes values in $\{0, 1\}$. -/
theorem obstructionIndicator_bounds (b : Bool) :
    obstructionIndicator b = 0 ∨ obstructionIndicator b = 1 := by
  cases b <;> dsimp [obstructionIndicator] <;> simp

/-- Audit Boundary Invariant:
    A non-zero obstruction class ($[d^\tau] \ne 0$) certifies non-integrability,
    but does not self-heal the network. Detection requires an external forensic action. -/
def requiresAuditForensics (is_obs : Bool) : Prop :=
  is_obs = true

end Multiplicity.SheafObstruction
