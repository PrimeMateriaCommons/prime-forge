# Gate 3 Pre-Flight & Milestone T4 Dependency Checklist

**Specification Reference:** ADR-NNNN Rev 2 §2.4–2.5, Milestone T3/T4 Interface  
**Milestone:** T3 Closure → T4 Deployment Gateway  
**Parent Workspace:** [`/run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT)  
**Governance State:** `NOT_EVALUATED`  

---

## 1. Context & Architectural Constraint

In accordance with the ADR and the governance mandate:
> *"T4 deployment is strictly forbidden until T3's completion evidence shows the transitive-under-computation residual is closed by proving that the template's cone computation agrees with Lean's elaborated kernel output (`#print axioms`)."*

Currently, **P2 is Partially Satisfied** and **T3 is In Progress**. Milestone T4 (Gate 3 Split: template-generated vs. handwritten modules, ledger schema migration) cannot commence deployment until the formal preconditions in this checklist are verified and signed off.

---

## 2. Gate 3 Pre-Flight Verification Checklist

| Item | Gate 3 Criterion | Current Status | Verification Artifact | Blocking Condition for T4 |
|---|---|---|---|---|
| **G3-01** | Formal audit harness passes 16/16 suites under `--strict` | <span style="color:green">**SATISFIED**</span> | [`reports/AUDIT_REPORT_LATEST.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/reports/AUDIT_REPORT_LATEST.md) | Must exit code 0 without any failures or warnings. |
| **G3-02** | Zero-write atomicity and kernel disjointness verified | <span style="color:green">**SATISFIED**</span> | [`template/tests/test_t1_minimal_activation.py`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/tests/test_t1_minimal_activation.py) (`AUD-T1-02`) | Template emission leaves all 1,637 kernel files byte-identical. |
| **G3-03** | Standard library manifest content-addressed and pinned | <span style="color:green">**SATISFIED**</span> | [`template/stdlib-manifest.json`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/stdlib-manifest.json) (`AUD-T3-08`) | Non-empty tree hash matching pinned `leanprover/lean4:v4.32.2`. |
| **G3-04** | Artifact 1 kernel dependency grounding | <span style="color:green">**SATISFIED**</span> | [`template/model/ConeModel.lean`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/model/ConeModel.lean) (`AUD-T3-03`) | Proves `model_over_approximates_kernel` with `#print axioms` bound. |
| **G3-05** | Mechanical Class-C gate completeness | <span style="color:green">**SATISFIED**</span> | [`template/cone_carrier.py`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/cone_carrier.py) (`AUD-T3-06`) | Rejects instances, macros, syntax, scoped opens, and elab rules. |
| **G3-06** | Substantive Coverage Argument (Artifact 3 residual) | <span style="color:orange">**PENDING CLOSURE**</span> | Formal coverage specification doc | Requires analytic proof that the 10 corpus partitions span all syntactic variation in $\mathcal{C}$. |
| **G3-07** | Option 2 → Option 3 Evidence Elevation Path | <span style="color:orange">**PENDING ELEVATION**</span> | Formal AST-to-Lean bridge specification | Elevating from weak evidence (empirical testing) to strong evidence (kernel-checked AST extractor). |
| **G3-08** | Governance status transition to Completed | <span style="color:orange">**PENDING SIGN-OFF**</span> | [`template/TEMPLATE-PLAN.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/TEMPLATE-PLAN.md) | Requires G1 review approval before flipping T3 to Completed and P2 to Satisfied. |

---

## 3. Explicit Path from "In Progress" to "Completed"

To formally advance Milestone T3 from **In Progress** to **Completed** and unlock full T4 deployment:

```mermaid
flowchart TD
    Step1["Step 1: Formalize Coverage Argument<br/>Prove 10 corpus partitions completely cover Class C variation"] --> Step2
    Step2["Step 2: Formal AST Correspondence Verification<br/>Mechanically extract Cone_model from Lean AST without manual fixtures"] --> Step3
    Step3["Step 3: G1 Governance Sign-Off<br/>Update TEMPLATE-PLAN.md: T3 -> Completed, P2 -> Satisfied"] --> Step4
    Step4["Step 4: Unlock Milestone T4<br/>Gate 3 Split & Ledger Schema Migration"]
```

### Actionable Deliverables Required:

1. **Formalization of the Coverage Argument (Closing Residual 3):**
   - The current 10-module corpus empirically validates $\text{Cone}_{\text{model}} \subseteq \text{Cone}_{\text{actual}}$.
   - To transition to complete closure, an explicit document must prove that any module $m \in \mathcal{C}$ that differs from the 10 partitions either falls into an equivalence class covered by the corpus or safely triggers `in_class_c = False` $\to$ `scan_status: "scanned"`.

2. **Automated Lean Model AST Evaluation (Closing Residual 2):**
   - In Milestone T3's Option 2, `ConeModel.evaluateAST` is checked via subprocess.
   - For complete elevation to Option 3 strong evidence, a Lean executable or compiler plugin must extract `ModuleAST` directly from source files and emit the exact `ConeModel.evaluateAST` output.

3. **G1 Governance Approval for Plan Transition:**
   - Once items 1 and 2 are documented and verified by the audit harness, the governed change process updates [`template/TEMPLATE-PLAN.md`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/template/TEMPLATE-PLAN.md):
     - `T3`: `In Progress` $\longrightarrow$ `Completed`
     - `P2`: `Partially Satisfied` $\longrightarrow$ `Satisfied with Test`
     - `T4`: `Blocked on T3 Closure` $\longrightarrow$ `Ready for Execution`

---

## 4. T4 Readiness Scope (Gate 3 Split)

When T3 closure is authorized, Milestone T4 will execute:
1. **Gate 3 Split Implementation:**
   - Modules emitted with `scan_status: "verified"` bypass the heavy post-hoc scanner.
   - Modules emitted with `scan_status: "scanned"` (unresolved imports or out-of-class syntax) retain mandatory post-hoc kernel scanning.
2. **Ledger Schema Migration:**
   - Update `.qortara/ledger.jsonl` schema to record `evidence_tier`, `honesty_tier`, and `scan_status` metadata.
3. **P4 Precondition Closure:**
   - Advance P4 ("Gate 3 Split: template-generated vs. hand-written") to Satisfied.
