# Milestone T6 Auditor-Independence Specification & Verification Criteria

**Document ID:** `T6-INDEPENDENCE-CRITERIA-v1`  
**Milestone:** T6 (`v0.7.0-t6`)  
**Governing Standard:** ADR-NNNN Rev 2 §2.6 (Criteria A1–A4), Precondition P6  
**Parent Workspace:** [`/run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT)  
**Governance State:** `NOT_EVALUATED` (strictly preserved)  

---

## 1. Context & Separation Principle

An audit harness cannot audit its own legitimacy. A test suite that self-reports passing status while running within the same codebase that emits the cone claims creates an epistemic loop.

Milestone T6 establishes **Four-Party Auditor Independence**, ensuring that an external auditor, equipped only with standard system utilities and independent toolchains, can evaluate the system's boundary integrity without relying on `run_audit.py`, `run-audit.sh`, or self-reported plan statuses.

The four distinct auditing boundaries are:
1. **Template Maintainer:** Authors the emission carrier and composition engine.
2. **Project Developer:** Provides module source and claims.
3. **Kernel Maintainer:** Maintains the formal Lean 4 kernel and trust anchor.
4. **Independent Auditor:** Verifies boundary containment from outside all three trees.

```mermaid
flowchart TD
    subgraph Part1 ["1. Template Boundary"]
        T["template/ (carrier)"]
    end
    subgraph Part2 ["2. Project Boundary"]
        P["app/ & model/ (project source)"]
    end
    subgraph Part3 ["3. Kernel Boundary"]
        K["prime-kernel/ (upstream anchor)"]
    end
    subgraph Part4 ["4. External Ecosystem Boundaries"]
        L["LexLean Compiler Tree"]
        PM["PrismPM Package Tree"]
    end
    
    A["Independent External Auditor"] -->|A1: Verifies P6 Read-Only Invariant| T
    A -->|A2: Verifies Fail-Closed Kernel Bounding| P
    A -->|A3: Verifies Kernel Disjointness & Proof Invalidation| K
    A -->|A4: Standalone Re-Verification without Template Tools| Part1
    A -->|Cross-Party Non-Modification| Part4
```

---

## 2. The Four Independence Invariants (A1–A4)

### A1 — Template Maintainer Boundary Invariant
- **Rule:** The template maintainer cannot retroactively expand a project's admitted cone once the project pins its root hash in `README.md`.
- **Auditor Verification Method (External):**
  - Compute `sha256sum README.md` before and after running the template emission.
  - The hash MUST remain byte-identical.
  - Absence or alteration of the managed section `<!-- BEGIN TEMPLATE-CONE -->` MUST result in immediate refusal, preventing ambient expansion.

### A2 — Project Developer Non-Bypass Invariant
- **Rule:** A project developer cannot bypass cone enforcement or sneak undeclared axioms into an emitted module without the kernel or Gate 3 scanner catching it.
- **Auditor Verification Method (External):**
  - Directly invoke `lean` via standard shell on any module declaring unadmitted axioms (`propext`, `Classical.choice`, `Quot.sound`).
  - Observe `#print axioms <decl>` output directly from the Lean binary.
  - Compare the output against the project's admitted root hash using an independent Python or shell one-liner:
    ```sh
    echo -n "$AXIOM" | sha256sum
    ```
  - Verify that the Gate 3 checker refuses or escalates the module to `scan_status: "scanned"` and rejects it if unadmitted.

### A3 — Kernel Maintainer Disjointness & Proof Invalidation
- **Rule:** The upstream kernel maintainer cannot alter the template's emission logic, and the template maintainer cannot modify the upstream kernel source (`prime-kernel/`).
- **Auditor Verification Method (External):**
  - Record the recursive SHA-256 tree digest of `prime-kernel/` (all 1,637 files).
  - Execute template compilation and emission passes across all representative corpora.
  - Re-compute the SHA-256 tree digest of `prime-kernel/`. The tree hash MUST match 100% (zero modification, zero mtime touch).

### A4 — Standalone Auditor Re-Verification (Zero-Template-Toolchain Dependency)
- **Rule:** An external auditor must be able to independently verify any module's cone membership and hash determinism using **only**:
  1. The module source text ($m$).
  2. The admitted root hash ($H_{\text{admitted}}$).
  3. The Lean compiler binary (`lean`).
  - Without running `run_audit.py`, without running `run-audit.sh`, and without importing `cone_carrier.py`.
- **Auditor Verification Command (POSIX Standard):**
  ```sh
  # 1. Extract elaborated axioms using standard Lean binary
  lean --run - << 'EOF'
  -- Standalone verification harness
  EOF
  
  # 2. Compute canonical cone hash via standard coreutils
  printf "%s\n" "Quot.sound" "propext" | sort -u | sha256sum
  ```

---

## 3. Cross-Party Non-Modification Protocol (T6 Inheritance of P5)

To ensure that template execution does not pollute or mutate external dependencies, Milestone T6 defines two explicit external path inputs:
- `LEXLEAN_SOURCE_PATH`: Local LexLean compiler tree.
- `PRISMPM_SOURCE_PATH`: Local PrismPM package manager tree.

### Non-Modification Witness Protocol:
1. Capture SHA-256 tree digest of `LEXLEAN_SOURCE_PATH`.
2. Capture SHA-256 tree digest of `PRISMPM_SOURCE_PATH`.
3. Capture SHA-256 tree digest of `prime-kernel/`.
4. Execute full template emission, composition, and ledger migration operations.
5. In a `try ... finally` block, verify:
   $$\Delta(\text{Tree}_{\text{LexLean}}) = \emptyset$$
   $$\Delta(\text{Tree}_{\text{PrismPM}}) = \emptyset$$
   $$\Delta(\text{Tree}_{\text{Kernel}}) = \emptyset$$

---

## 4. T6 Exit & Sign-Off Criteria

Milestone T6 will be deemed complete **only when**:
1. An independent verification script (`scripts/external_audit_verify.sh`) executes outside the Python harness using standard coreutils and the pinned `lean` binary.
2. A1, A2, A3, and A4 are validated against isolated, read-only copies of the trees.
3. The cross-party non-modification checks verify zero-byte divergence across `prime-kernel/`, LexLean, and PrismPM trees.
4. A formal auditor-independence attestation document is produced and signed by an independent party.
