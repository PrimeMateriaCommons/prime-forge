# Milestone T3 Scope Specification & Soundness Contract

**Status:** Normative Scope Specification (Prerequisite to T3 Theorem Formulation)  
**Milestone:** T3 (`v0.4.0-t3`)  
**Parent Plan:** [`template/TEMPLATE-PLAN.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/TEMPLATE-PLAN.md)  
**Date:** 2026-11-27  
**Chosen Option:** `Option 2 (Class-Tested Weak Evidence)` — with Option 3 Lean theorem interface defined for future strong elevation.

---

## 1. Subject of the Proof & Option Selection

`chosen_option = "Option 2"` (Class-Tested Weak Evidence)
- **Proof Subject**: A formal Lean 4 model of the cone evaluation function (`ConeModel.evaluate`).
- **Implementation Subject**: The Python-based template cone-carrier engine (`template/cone_carrier.py`).
- **Residual Trust**: Transferred to the correspondence argument between `ConeModel` and `cone_carrier.py`.
- **Elevation Path**: Full T4 deployment requires upgrading `chosen_option` to `Option 3` (Lean-Checked Strong Evidence, where the Lean parser is directly proved).

---

## 2. Formal Safety Chain & Correspondence Direction

Soundness requires that no module is admitted whose kernel cone exceeds the declared admitted cone. The formal safety chain is:

```
Cone_kernel ⊆ Cone_model ⊆ Cone_actual ⊆ Cone_admitted
    ⟹ Cone_kernel ⊆ Cone_admitted
```

### 2.1 Directional Constraint
- **Kernel Theorem**: Proves safe over-approximation of the model over the elaborated kernel output:
  $$\forall m, \; \text{Cone}_{\text{kernel}}(m) \subseteq \text{Cone}_{\text{model}}(m)$$
- **Correspondence Argument**: Establishes that the model serves as a **lower bound** for the actual parser:
  $$\forall m, \; \text{Cone}_{\text{model}}(m) \subseteq \text{Cone}_{\text{actual}}(m)$$
- **Safety Consequence**: Any divergence in the actual code relative to the formal model can only make the actual parser more conservative (over-approximating further or escalating to `scan_status: "scanned"`), never more permissive.

---

## 3. Provenance & Ledger Schema Mapping (P4 Alignment)

Under Option 2 weak completion evidence, crossings emitted by the template are marked:
```yaml
crossing_type: "template_generated"
template_portion:
  admitted_root_hash: "<sha256>"
  module_cone_hash: "<sha256>"
  evidence_tier: "weak"
  scan_status: "verified" | "scanned"
  in_class_c: true | false
  unresolved_imports: []
  scanner_result:
    scanned_cone_hash: "<sha256>"
    scan_passed: true | false
verdict: "certified" | "gate3_partial"
```

### 3.1 Definition of Class C and Model Supported Fragment M
Under Option 2, `scan_status: "verified"` cannot rest merely on whether the parser succeeded; it requires that the module's syntax falls strictly within both the parser's syntactic boundary $\mathcal{C}$ and the formal Lean model's supported fragment $\mathcal{M}$.

#### Class $\mathcal{C}$ (Parser Syntactic Boundary — Conservative Alignment with $\mathcal{M}$)
A module $m$ is in **Class $\mathcal{C}$** if and only if it satisfies all of the following mechanical syntactic checks, aligning strictly with the three elaboration mechanisms modeled in `HasAxiomElab`:
1. **Explicit Axiomatic Marking**: Every axiom used or declared is explicitly named in lexical declarations (`axiom Name : ...`, `\axiom`, or `axioms: [...]`). Wildcard open statements (`open ... _`, `open ... *`) are absent.
2. **Deterministic Import Closure**: All module imports are finite, fully qualified, and refer exclusively to known local or standard modules. No dynamic macros, computed import paths, or unresolvable foreign symbols are used.
3. **Strict Elaboration Surface Bounding (Alignment with `HasAxiomElab`)**:
   - Class $\mathcal{M}$ is formally defined as the fragment where `#print axioms` is exhausted by direct declarations, annotations, and transitive imports.
   - Any syntactic mechanism capable of triggering out-of-model elaboration — including instance declarations (`instance`), scoped opens (`open ... in`), notation extensions (`notation`, `infix`, `syntax`), macro definitions (`macro`), or custom options (`set_option`) — causes the parser to evaluate $\text{in\_class\_c} = \text{false}$.
   - *Soundness Guarantee:* By rejecting all out-of-model elaboration mechanisms, the first arrow `#print_axioms(m, ax) \implies \text{HasAxiomElab}(m, ax)$ holds constructively for all $m \in \mathcal{C}$. Modules using those mechanisms simply fall back to `scan_status: "scanned"` (where Gate 3 executes its post-hoc scan).

#### Class $\mathcal{M}$ (Model Supported Fragment) & Alignment Invariant
The formal Lean model `ConeModel.evaluate` supports the fragment $\mathcal{M}$ consisting of declarations where elaborator dependencies are expressible as finite dependency graphs.
- **Inclusion Guarantee:** Because Check 3 is strictly conservative (requiring explicit instance and declaration enumeration), every module passing the parser's syntactic checks is guaranteed to reside in the model's supported fragment:
  $$\mathcal{C} \subseteq \mathcal{M}$$

---

## 3. Three-Part Soundness Architecture: The Composition Chain

The claim that `scan_status: "verified"` guarantees adherence to `Cone_admitted` rests on three distinct, non-conflated artifacts:

### 3.1 Artifact 1: Lean Kernel Theorem (Mathematical Proof)
Proves soundness of the formal Lean model over the kernel's elaborated output for all modules in $\mathcal{M}$:
$$\forall m \in \mathcal{M}, \quad \text{Cone}_{\text{kernel}}(m) \subseteq \text{Cone}_{\text{model}}(m)$$

### 3.2 Artifact 2: Parser Guarantee (Empirical Property Test)
Proves that the Python implementation never assigns `in_class_c = true` to a module outside the model's supported domain $\mathcal{M}$:
$$\forall m, \quad \text{in\_class\_c}(m) = \text{true} \implies m \in \mathcal{M}$$
Verified by property tests over a syntactic corpus asserting that `ConeModel` evaluation is well-defined and finite for all admitted modules.

### 3.3 Artifact 3: Correspondence Argument (Class-Tested Lower Bound)
Proves that over Class $\mathcal{C}$, the Lean model serves as a lower bound for the actual parser's computed cone:
$$\forall m \in \mathcal{C}, \quad \text{Cone}_{\text{model}}(m) \subseteq \text{Cone}_{\text{actual}}(m)$$
Verified by class-testing comparing `ConeModel` evaluations directly against `cone_carrier.py` outputs.

### 3.4 Composition (The Provenance Guarantee)
When the template emits a module with `scan_status: "verified"` (meaning `in_class_c(m) = true`, imports resolved, and `Cone_actual(m) ⊆ Cone_admitted(m)`), the three artifacts compose cleanly:

```
in_class_c(m) = true
  ⟹ m ∈ ℳ                                         (Artifact 2: Parser Guarantee)
  ⟹ Cone_kernel(m) ⊆ Cone_model(m)                (Artifact 1: Kernel Theorem)
  ⟹ Cone_model(m) ⊆ Cone_actual(m)                (Artifact 3: Correspondence Argument)
  ⟹ Cone_actual(m) ⊆ Cone_admitted(m)             (Template's Emission Check)
  ⟹ Cone_kernel(m) ⊆ Cone_admitted(m)             (Soundness Conclusion)
```

### 3.5 Normative Soundness Conclusion (Conditional Guarantee)
> **Conditional Guarantee:** For every module the template emits with `scan_status: "verified"` (i.e. where `in_class_c(m) = true`), conditional upon the validity of the stdlib manifest (`manifest_correct`) and coverage of the class-tested correspondence argument (`class_testing_covers(m)`), the module's actual elaborated kernel cone is guaranteed to be a subset of the admitted cone:
> $$\forall m, \quad \left( \text{in\_class\_c}(m) = \text{true} \;\wedge\; \text{manifest\_correct} \;\wedge\; \text{class\_testing\_covers}(m) \right) \implies \text{Cone}_{\text{kernel}}(m) \subseteq \text{Cone}_{\text{admitted}}(m)$$

### 3.6 T3 Completion Evidence Obligation
Milestone T3 completion requires establishing **both** Artifact 1 and Artifact 3:
1. **Artifact 1 (Lean Theorem):** Kernel-checked theorem proving `Cone_kernel(m) ⊆ Cone_model(m)` over Class $\mathcal{M}$.
2. **Artifact 3 (Correspondence Argument):** Recorded class-testing evidence over Class $\mathcal{C}$ establishing `Cone_model(m) ⊆ Cone_actual(m)`.
- *Relative Validity:* Artifact 3's coverage is strictly relative to the `stdlib-manifest.json` pinned at the time of proof. A subsequent manifest regeneration invalidates Artifact 3's coverage and mandates its re-execution.
- "T3 Complete" is strictly defined as both artifacts verified and checked; Artifact 1 alone is insufficient for closure.

---

## 4. Standard Library Manifest, Import Classification & Named Residuals

### 4.1 Standard Library Manifest (`stdlib-manifest.json`)
The second clause of Check 3 ("contained in finite, resolved standard libraries") is anchored to a content-addressed manifest pinned in the template. An import is treated as an approved standard library if and only if its package identifier and tree digest match an entry in `stdlib-manifest.json`.

### 4.2 Local vs. External Import Path Classification Rule
- **Operative Predicate**: A module import is classified as "local" if and only if its relative path resolves strictly **inside the project root directory** without directory traversal (`../`).
- **Illustrative Layout**: In standard template repositories, these paths typically reside under directories such as `model/`, `app/src/`, `features/`, but the operative rule is root-confinement, not directory naming.
- **External Imports**: Any import resolving outside the project root and not present in `stdlib-manifest.json` is classified as `unresolved_imports`, immediately forcing `scan_status: "scanned"` and preventing unverified recursion.

### 4.3 Manifest Change Governance (Protected Operation & G1 Dependency)
Modifications to `stdlib-manifest.json` alter the Class $\mathcal{C}$ boundary for any module importing standard libraries.
- **Execution Constraint**: The manifest regeneration procedure is declared but **not executable until G1 (Governance Owner / Decision Authority) is established**. Until G1 exists, the manifest pin is immutable; any required manifest update is blocked and deferred.
- **Procedure (when G1 exists)**:
  1. Re-computation of canonical tree digests for upgraded standard packages under a pinned Lean toolchain version.
  2. Mandatory re-execution of the full Class $\mathcal{C}$ parser guarantee property tests.
  3. Re-execution of Artifact 3 class-testing across the newly bounded Class $\mathcal{C}$.
  4. Git commit audit trail documenting authorization by the project steward (G1).

### 4.4 Formally Named Residuals Before First `verified` Module
1. **Stdlib Manifest Trust Residual:** The parser trusts the hashes in `stdlib-manifest.json` as certifying that standard packages do not contain unannotated axiom-bearing ambient instances. If a pinned stdlib release itself contains a forbidden axiom, the manifest's trust premise is breached.
2. **Path Classification Residual:** Path classification bounds local inspection to the project root. Symlinks pointing outside the project root are treated strictly as external unless explicitly resolved within `local_context`.
3. **Weak-Evidence Model-to-Code Coverage Residual:** Artifact 3's coverage is bounded strictly by the class-testing sample's coverage. For modules emitted with `scan_status: "verified"`, **the Gate 3 scanner does not run**. Therefore, the safety net for `verified` modules is the class-testing's coverage alone. If a module in Class $\mathcal{C}$ contains syntax outside the class-testing sample, it is verified under an argument that does not cover it. The class-testing coverage is the residual, and the plan's guarantee is explicitly conditional upon it.

---

## 5. Diagnostic Refusal Schema

### 5.1 Refusal Record with `reason_class`
Refusals emitted under `T1-REFUSAL-CONE-VIOLATION` distinguish diagnostic categories via `reason_class`:
- `semantic_violation`: The module's computed cone exceeds the admitted root hash (`Cone_actual ⊄ Cone_admitted`).
- `parser_limitation`: The module uses valid Lean syntax outside Class $\mathcal{C}$ (Check 3 conservative boundary); eligible for Gate 3 scan.
- `unresolved_imports`: The module is in Class $\mathcal{C}$ but imports unresolved external modules.

---

## 6. Circularity Analysis & Kernel Disjointness (P5 Resolution)

- **Kernel Provenance**: The PRIME kernel (`prime-kernel/`) is **not template-generated**. It is hand-written, formally maintained, and resides entirely outside the template's output path.
- **Structural Disjointness**: The template's write surface is strictly confined to the user project directory. Writing into `prime-kernel/` is structurally forbidden and verified by automated regression test (`tests/test_t1_minimal_activation.py`).
- **Resolution**: Because the kernel is upstream and independent of the template, no bootstrapping cycle exists ($\text{Kernel} \to \text{Template} \to \text{App}$, with no feedback loop). P5 is **Satisfied with Test**.
