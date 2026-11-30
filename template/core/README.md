# Cone-Carrier Core Engine (`template/core`)

> **SUBSYSTEM:** PRIME Monorepo Verification & Template Engine  
> **COMPONENT:** `template/core`  
> **ENGINES:** `cone_carrier.py` (Parameterization & Emission) · `gate3_checker.py` (Dual-Track Gate 3 Crossing)  
> **SPECIFICATION:** ADR-NNNN Rev 2 §2.2–2.5, ADR-0002, Milestones T2 (`v0.3.0-t2`), M2 (`v0.3.0-m2`), T4 (`v0.5.0-t4`)

---

## Executive Summary

The `template/core` engine is the foundational verification and generation backbone of the PRIME template architecture. Historically, code generation engines emitted unconstrained models whose axiom cones were audited only *post-hoc* at Gate 3. This created load-bearing vulnerabilities regarding scanner completeness, silent omissions, and ambiguous verification boundaries (`absent-as-expected` vs. `absent-unexpected`).

`template/core` transforms the template from an unconstrained scaffold into an authentic, fail-closed **Cone-Carrier**:
1. **Upfront Cone Parameterization:** Reads admitted axiom boundaries directly from the hermetic `<!-- BEGIN TEMPLATE-CONE -->` managed section in `README.md`.
2. **Deterministic Root Hashing:** Computes cryptographic root hashes over canonical axiom identifier sets, establishing a verifiable mathematical anchor against the empty-set SHA-256 digest (`sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`).
3. **Fail-Closed Emission Skeleton:** Strictly enforces that candidate modules satisfy the cone containment condition $\mathcal{C}_{\text{module}} \subseteq \mathcal{C}_{\text{admitted}}$ *prior to emission*. Violations immediately trigger typed refusals (`T1-REFUSAL-CONE-VIOLATION`) and halt compilation.
4. **Constitutional Silence / Inaction Principle ($\\Xi_m$):** Enforces deterministic fail-closed refusal and non-emission under uncertainty, schema drift, or missing policy blocks.
5. **Dual-Track Gate 3 Crossing:** Evaluates verified provenance across dual tracks—enabling fast-path evaluation for certified template-generated artifacts while maintaining a full retained kernel scanner for post-hoc validation.

---

## Mathematical Overview & Formal Model

### 1. The Axiom Cone & Containment Relation

Let $\\mathcal{U}$ be the universe of formal kernel constants and axioms recognized by the Lean 4 proof environment (including kernel constants such as `propext`, `Quot.sound`, `Classical.choice`, and forbidden non-constructive constants like `sorryAx` or `*.native_decide.ax_*`).

For any Lean module $M$, the **module axiom cone** $\\mathcal{C}(M) \subset \mathcal{U}$ is the minimal set of ground axioms required to establish the validity of all theorems declared in $M$:

$$\\mathcal{C}(M) = \bigcup_{T \in \text{Theorems}(M)} \text{Axioms}(T)$$

Let $\\mathcal{C}_{\\text{admitted}}$ be the authorized cone set declared in the module governance envelope. The core safety condition for emission is defined as:

$$\\mathcal{P}_{\\text{admissibility}}(M) \iff \mathcal{C}(M) \subseteq \mathcal{C}_{\\text{admitted}}$$

If $\\mathcal{C}(M) \not\\subseteq \mathcal{C}_{\\text{admitted}}$, the engine emits no artifact, raising:

$$\\text{Refusal}(M) = \\langle \text{T1-REFUSAL-CONE-VIOLATION}, \; \mathcal{C}(M) \setminus \mathcal{C}_{\\text{admitted}} \\rangle$$

### 2. Canonical Deterministic Cone Hashing

To ensure portable, bit-level verifiable references across toolchains and execution gates, axiom sets are mapped into a single cryptographic digest:

$$\\mathcal{H}(\\mathcal{C}) = \\begin{cases} 
\\text{sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855} & \\text{if } \mathcal{C} = \emptyset \\[8pt]
\\text{SHA-256}\\left(\\bigoplus_{a \in \text{Sort}(\mathcal{C})} (a \parallel \texttt{"\\n"})\\right) & \\text{if } \mathcal{C} \neq \emptyset 
\\end{cases}$$

where $\\text{Sort}(\\mathcal{C})$ is the lexicographically sorted sequence of canonical UTF-8 identifier strings.

### 3. Constitutional Axiom $\\Xi_m$ (Deterministic Silence)

Under the governance rules of the Multiplicity / PRIME constitution, an automated agent or emission pipeline must obey the principle of non-action under uncertainty:

$$\\forall \\sigma \\in \\Sigma, \quad \text{Uncertain}(\\sigma) \implies \text{Emit}(\\sigma) = \bot \; (\\text{Refusal})$$

In `cone_carrier.py`, any parse ambiguity, corrupted TOML specification, missing comment boundary, or undeclared axiom produces an unswallowable `ConeCarrierRefusal`, prohibiting silent fallback, mock data generation, or default acceptance.

### 4. Gate 3 Dual-Track Crossing Topology

`gate3_checker.py` models Gate 3 verification as a formal state machine operating over two distinct verification paths:

```mermaid
flowchart TD
    Candidate["Candidate Module M"] --> CheckType{"Crossing Type & Provenance"}
    
    CheckType -->|"template_generated & verified"| FastTrack["Fast Path: Provenance & Containment Verification"]
    CheckType -->|"template_generated & scanned"| ScannerTrack["Retained Path: Post-Hoc Kernel Scanner"]
    CheckType -->|"hand_written / unverified"| FullAudit["Full Code Inspection & Kernel Audit"]

    FastTrack --> VerifyContainment{"C(M) ⊆ C_admitted?"}
    ScannerTrack --> RunKernelScan["Execute Kernel Probes"]
    FullAudit --> RunKernelScan

    RunKernelScan --> VerifyContainment

    VerifyContainment -->|"Yes"| EmitRecord["Emit Gate 3 Crossing Ledger Record (PASS)"]
    VerifyContainment -->|"No"| GateRefusal["Gate 3 Refusal: T3-REFUSAL-CONE-EXPANSION (HALT)"]
```

---

## File Structure & Engine Components

| Script | Role | Enforced Standards |
|---|---|---|
| [`cone_carrier.py`](cone_carrier.py) | **Cone Extraction & Emission Engine:** Reads `<!-- BEGIN TEMPLATE-CONE -->` blocks, parses TOML parameters, computes canonical SHA-256 root digests, verifies subset containment, and binds results to `CONFORMANCE.md` honesty tiers. | ADR-NNNN §2.2, ADR-0002, Milestone T2/M2 |
| [`gate3_checker.py`](gate3_checker.py) | **Dual-Track Gate 3 Verifier:** Dispatches modules across verified fast-path or retained scanner tracks, captures scan receipts, and generates immutable ledger crossing records. | ADR-NNNN §2.4–2.5, Milestone T4 |

---

## Operational Verification

To execute self-tests and verify cone carrier semantics:

```bash
# Test cone-carrier extraction and subset containment
python3 cone_carrier.py

# Test Gate 3 dual-track evaluator
python3 gate3_checker.py
```
