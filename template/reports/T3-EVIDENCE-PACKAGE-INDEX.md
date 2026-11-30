# Milestone T3 Evidence-Package Index & Bill of Materials

**Specification:** `uor/evidence-index/v1`  
**Milestone:** T3 (`v0.4.0-t3`)  
**Parent Workspace:** [`/run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT)  
**Governance State:** `NOT_EVALUATED`  
**Toolchain Pin:** `leanprover/lean4:v4.32.2`  

---

## 1. Compositional Proof Chain Architecture

Milestone T3 establishes that for any module $m$ passing the template's mechanical static checks, the module's true kernel elaboration cone is bounded by the admitted cone:

$$\forall m, \quad (\text{in\_class\_c}(m) \land \text{manifest\_correct} \land \text{class\_testing\_covers}(m)) \implies \text{Cone}_{\text{kernel}}(m) \subseteq \text{Cone}_{\text{admitted}}(m)$$

The evidence package decomposes this obligation into five mutually referencing, independently auditable artifacts:

```mermaid
flowchart TD
    A["Artifact 1: Lean Kernel Theorem<br/>(ConeModel.lean)"] -->|Proves Over-Approximation| C["Compositional Boundary"]
    B["Artifact 2: Parser & Invariants<br/>(cone_carrier.py)"] -->|Enforces Class C & Cone Check| C
    D["Artifact 3: Correspondence Corpus<br/>(test_t3_artifact3_correspondence.py)"] -->|Empirical Witness| C
    E["Stdlib Manifest<br/>(stdlib-manifest.json)"] -->|Content-Addressed Pin| C
    C --> F["T3 Completion Report<br/>(T3-COMPLETION-REPORT.md)"]
```

---

## 2. Immutable Bill of Materials (BOM)

| Artifact Ref | Canonical Path | Form / Format | Content Digest (SHA-256) | Role & Normative Obligation |
|---|---|---|---|---|
| **Artifact 1** | [`template/model/ConeModel.lean`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/model/ConeModel.lean) | Lean 4 source | `eec62f1c30d31bb990fa38fe76dffdafe0a37920aa70058b292f7584105dd362` | Proves `model_over_approximates_kernel` over Class $\mathcal{M}$ ASTs; ground-truth `#print axioms` verified. |
| **Artifact 2** | [`template/cone_carrier.py`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/cone_carrier.py) | Python 3 source | `116cb79d46c827c1b5059d44a2c5ea5bcf071658e4e7e60e0a58a9e88d05ddbc` | Production carrier: evaluates `check_class_c_membership`, computes axiom sets, enforces fail-closed atomicity. |
| **Artifact 3 (Harness)** | [`template/tests/test_t3_artifact3_correspondence.py`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/tests/test_t3_artifact3_correspondence.py) | Python 3 test | `ae90cb64670cbdf49b867c2688dd6a36f73ea7ea59cfd22941cbf822bc21503e` | Correspondence harness: executes Lean model subprocess probe and tests 10 representative syntactic modules. |
| **Artifact 3 (Data)** | [`template/evidence/artifact_3_correspondence_evidence.json`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/evidence/artifact_3_correspondence_evidence.json) | JSON ledger | `6067b545f917539031ef09c7333eb5896a7751a0210fc6011c764faea33f6a61` | Recorded test execution witness for $\text{Cone}_{\text{model}} \subseteq \text{Cone}_{\text{actual}}$ across corpus. |
| **Stdlib Manifest** | [`template/stdlib-manifest.json`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/stdlib-manifest.json) | JSON ledger | `7eb8be6f1947b1c3132e01df222d4f8ff14c77609ee366113b567d4ca4bf454d` | Pins `Lean.Init` and `Lean.Std` canonical trees; content-addressed to pinned toolchain. |
| **Evidence Report** | [`template/evidence/T3-COMPLETION-REPORT.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/evidence/T3-COMPLETION-REPORT.md) | Markdown document | `fc61829f0e1f727c00eeea4fb57b7f9bbd0da0e0e1eb7054f0a061a7a7bb6291` | Governance report summarizing the theorem, trust boundary, coverage argument, and active residuals. |
| **Parent Plan** | [`template/TEMPLATE-PLAN.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/TEMPLATE-PLAN.md) | Markdown document | `1732e70e980dd9fe3eb9e0f6b4a24c53d06283d5a574cb1855a01e3b6eb4316c` | Canonical plan defining milestones T1–T7 and tracking gating criteria. |

---

## 3. Artifact Component Details

### 3.1 Artifact 1: Lean 4 Soundness Theorem
- **File:** `template/model/ConeModel.lean`
- **Theorem Statement:**
  ```lean
  theorem model_over_approximates_kernel (m : ModuleAST) (ax : AxiomId) :
      HasAxiomElab m ax → ax ∈ evaluateAST m
  ```
- **Elaboration Mechanisms Covered:**
  1. `directAxiom`: Explicit declaration of an axiom statement in the module.
  2. `annotAxiom`: Structured annotations declaring an explicit axiom set.
  3. `transImport`: Transitive closure over local module dependencies.
- **Kernel Verification Command:**
  ```sh
  lean model/ConeModel.lean
  ```
- **Kernel Axiom Grounding:**
  ```text
  'ConeModel.model_over_approximates_kernel' depends on axioms: [propext, Quot.sound]
  ```

### 3.2 Artifact 2: Mechanical Class-C Predicate
- **File:** `template/cone_carrier.py`
- **Predicate:** `check_class_c_membership(module_source, local_context=None) -> bool`
- **Parser Constraints:**
  - Evaluates strictly before import resolution or elaboration.
  - Rejects wildcard opens (`open Foo (_)` / `open Foo (*)`) and scoped opens (`open ... in`, `open scoped`).
  - Rejects all macro, syntax, and custom elaborator directives (`macro`, `syntax`, `elab`, `elab_rules`).
  - Rejects dynamic notations (`notation`, `infix`, `prefix`, `postfix`).
  - Rejects typeclass instance declarations (`instance`, `attribute [instance]`, `local instance`).
  - Rejects unsafe and foreign code (`unsafe`, `extern`, `set_option`).
  - Recursively validates all resolved local modules passed via `local_context`.

### 3.3 Artifact 3: Class-Testing Correspondence Corpus
- **Files:** `template/tests/test_t3_artifact3_correspondence.py` + `template/evidence/artifact_3_correspondence_evidence.json`
- **Corpus Coverage:**
  - `CORP-01`, `CORP-02`: Zero-axiom pure theorems and inductive data types ($\text{Cone} = \emptyset$).
  - `CORP-03`, `CORP-04`, `CORP-05`: Explicit canonical Lean axioms (`Classical.choice`, `propext`, `Quot.sound`).
  - `CORP-06`: Custom domain-specific $\kappa$-labeled axiom (`Prime.silence_default`).
  - `CORP-07`: Structured comment annotations (`axioms: [...]`).
  - `CORP-08`: Approved standard library imports (`import Init`).
  - `CORP-09`: Resolved local dependency context without ambient instances.
  - `CORP-10`: Order-independent permutation consistency.
- **Reproducibility Test:**
  `run_audit.py` copies the entire template directory into an isolated temporary scratchpad, re-executes the harness, and verifies that the resulting `artifact_3_correspondence_evidence.json` is byte-identical (`AUD-T3-04`).

### 3.4 Approved Standard Library Manifest
- **File:** `template/stdlib-manifest.json`
- **Canonical Content:**
  ```json
  {
    "spec": "uor/stdlib-manifest/v1",
    "toolchain_pin": "leanprover/lean4:v4.32.2",
    "recompute_script": "scripts/recompute_manifest.py",
    "approved_libraries": {
      "Init": {
        "canonical_name": "Lean.Init",
        "tree_hash": "sha256:f79218d191e21b98fd9595f075ea1c734f2c67ef7034dffcc9ede4619c3ad49d",
        "description": "Standard Lean 4 initialization core"
      },
      "Std": {
        "canonical_name": "Lean.Std",
        "tree_hash": "sha256:4bd46ef62ba56a77cb3c6453346671a809ccd665fc1f5334e4b1b9dce01f3245",
        "description": "Verified standard data structures library"
      }
    }
  }
  ```
