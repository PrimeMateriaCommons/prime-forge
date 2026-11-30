# Artifact 3 Coverage Argument & Ground-Truth Correspondence Specification

**Status:** Formal Evidence Document (Artifact 3)  
**Milestone:** T3 (`v0.4.0-t3`)  
**Parent Plan:** [`template/TEMPLATE-PLAN.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/TEMPLATE-PLAN.md)  
**Pinned Toolchain:** `leanprover/lean4:v4.32.2`  
**Date:** 2026-11-27  

---

## 1. Ground Truth Definitions: `Cone_kernel` vs `Cone_model` vs `Cone_actual`

To eliminate ambiguity across empirical comparisons, the three computations are formally grounded:

1. **`Cone_kernel(m)` (Ground-Truth Elaborator Axioms):**
   - The exact set of axioms reported by Lean 4's kernel for module $m$, formally obtained via Lean's `#print axioms <decl>` elaboration output under pinned toolchain `leanprover/lean4:v4.32.2`.
   - Modeled constructively in Lean 4 via inductive predicate `ConeModel.HasAxiomElab m ax`.

2. **`Cone_model(m)` (Formal AST Model Evaluator):**
   - The recursive AST evaluation function `ConeModel.evaluateAST m` defined in [`template/model/ConeModel.lean`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/model/ConeModel.lean).
   - Proven by Lean 4's kernel to over-approximate `Cone_kernel`:
     $$\forall m, \; \forall ax, \quad \text{HasAxiomElab}(m, ax) \implies ax \in \text{evaluateAST}(m)$$

3. **`Cone_actual(m)` (Production Python Parser):**
   - The actual implementation in [`template/cone_carrier.py`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/cone_carrier.py) (`compute_module_axioms`).
   - Recursively parses lexical statements and local dependency contexts, computing the canonical digest.

---

## 2. The Space of Variation in Class $\mathcal{C}$

Class $\mathcal{C}$ is the conservative syntactic fragment defined in [`template/docs/T3-SCOPE-SPECIFICATION.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/docs/T3-SCOPE-SPECIFICATION.md). The variations that can occur within Class $\mathcal{C}$ are spanned by five orthogonal dimensions:

1. **Axiomatic Multiplicity & Naming Dimension:**
   - Empty axiomatic cone ($\emptyset$ axioms).
   - Core Lean 4 standard axioms (`Classical.choice`, `propext`, `Quot.sound`).
   - Domain-specific / prime-lawful $\kappa$-axioms (e.g., `Prime.silence_default`, `Prime.neutrality`).
   - Multi-axiom sets, combinations, and arbitrary declaration orderings (permutations).
2. **Syntactic Representation Dimension:**
   - Standard Lean 4 `axiom` declarations (`axiom Name : Type`).
   - LexLean LaTeX-style notations (`\axiom Name : Type`).
   - Structured comment manifests (`-- axioms: [Ax1, Ax2]`).
3. **Declaration Kind Dimension:**
   - Pure equational theorems (`theorem t : x = x := rfl`).
   - Inductive data types (`inductive D | mk`).
   - Explicit definitions (`def foo : Nat := 0`).
4. **Import Topology Dimension:**
   - Isolated single-file modules without imports.
   - Modules importing pinned standard libraries (`import Init`).
   - Multi-module dependency DAGs importing clean local sibling modules.
5. **Transitive Negative Boundary Dimension:**
   - Direct ambient instances or wildcard opens in the root module (forcing `scan_status: "scanned"`).
   - Hidden ambient instances located inside imported local modules (forcing `scan_status: "scanned"` via recursive inspection).

---

## 3. Coverage Analysis of the 10-Case Test Corpus

The test corpus in [`template/tests/test_t3_artifact3_correspondence.py`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/tests/test_t3_artifact3_correspondence.py) maps onto the five variation dimensions:

| Test Case | Description | Dimension Covered | `Cone_model` | `Cone_actual` | Lower Bound $\text{Cone}_{\text{model}} \subseteq \text{Cone}_{\text{actual}}$ |
|---|---|---|---|---|---|
| **CORP-01** | Pure equational theorem | Dimension 3 (pure) | $\emptyset$ | $\emptyset$ | **Holds** ($\emptyset \subseteq \emptyset$) |
| **CORP-02** | Inductive type definition | Dimension 3 (data) | $\emptyset$ | $\emptyset$ | **Holds** ($\emptyset \subseteq \emptyset$) |
| **CORP-03** | `Classical.choice` | Dimension 1 (core) | `{"Classical.choice"}` | `{"Classical.choice"}` | **Holds** |
| **CORP-04** | `propext` | Dimension 1 (core) | `{"propext"}` | `{"propext"}` | **Holds** |
| **CORP-05** | `propext` + `Quot.sound` | Dimension 1 (multi) | `{"propext", "Quot.sound"}` | `{"propext", "Quot.sound"}` | **Holds** |
| **CORP-06** | `Prime.silence_default` | Dimension 1 ($\kappa$-axiom) | `{"Prime.silence_default"}` | `{"Prime.silence_default"}` | **Holds** |
| **CORP-07** | Structured annotation | Dimension 2 (comment) | `{"Classical.choice", "propext"}` | `{"Classical.choice", "propext"}` | **Holds** |
| **CORP-08** | Approved stdlib import (`Init`) | Dimension 4 (stdlib) | $\emptyset$ | $\emptyset$ | **Holds** |
| **CORP-09** | Clean local import | Dimension 4 (local DAG) | $\emptyset$ | $\emptyset$ | **Holds** |
| **CORP-10** | 3-axiom permutation | Dimension 1 (permutation) | `{"Classical.choice", "Prime.neutrality", "Quot.sound"}` | `{"Classical.choice", "Prime.neutrality", "Quot.sound"}` | **Holds** |

---

## 4. Uncovered Space & The Residual Argument

### 4.1 What is Uncovered
- Custom Lean 4 tactics or elaboration plugins that synthesize terms without syntactic representation.
- Multi-file circular import cycles (disallowed by Lean 4 compiler).
- Complex mutual inductive types spanning across multiple external packages.

### 4.2 Why the Uncovered Region is Safe (The Residual Argument)
The safety of the architecture does not require the 10-case sample to cover all conceivable Lean 4 syntax. Safety is guaranteed by the **strict conservatism of Check 3**:
1. Any module utilizing syntax outside the five covered dimensions (e.g. dynamic macros, unannotated ambient instances, custom notations, `set_option`, or unresolvable external packages) evaluates to $\text{in\_class\_c} = \text{false}$ or `unresolved_imports`.
2. This is empirically established by the **5-Dimension Completeness Property Test** in `tests/test_t3_artifact3_correspondence.py`, which systematically asserts that out-of-model constructs (`open ... in`, `set_option`, `notation`, `infix`, `instance`, `macro`) reject from Class $\mathcal{C}$ ($\text{in\_class\_c} = \text{false}$).
3. For all such modules, `scan_status` is forced to `"scanned"`.
4. Consequently, **the Gate 3 post-hoc scanner executes on all uncovered syntax**.
5. The subset check $\text{Cone}_{\text{actual}} \subseteq \text{Cone}_{\text{admitted}}$ skips the scan exclusively for modules verified to reside within the covered syntactic boundaries of Class $\mathcal{C}$.
