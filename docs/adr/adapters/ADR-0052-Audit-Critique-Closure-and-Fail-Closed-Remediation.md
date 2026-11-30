# ADR-0052: Formal Closure Plan for the PRIME Audit Report and Systematic Fail-Closed Remediation

## Status
Accepted

> **Preserved line (verbatim, mandatory):**
> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

---

## 1. Context & Problem Statement

The comprehensive audit report [`docs/PRIME-AUDIT-REPORT-2026-11-29.md`](../PRIME-AUDIT-REPORT-2026-11-29.md) and preliminary technical review (`docs/prime_technical_review.md` / `docs/prime_mathematical_evidence_graphics.pdf`) systematically evaluated the PRIME monorepo and its associated components across 24 core findings.

While the primary judging engines (`crates/phase6-audit` and `crates/phase7-federation`) enforce rigorous fail-closed mathematical semantics, the audit identified three critical areas requiring explicit remediation to be completely satisfied:

1. **In-Tree Fail-Open Scaffolding in `template/prime-kernel/run_tests.py` (PRIME-001 through PRIME-004 analogs):**
   - In `run_tests.py:91-97`, `parse_axioms()` returns an empty list (`[]`) if the command output does not match expected regexes. An execution failure or missing output is thus indistinguishable from a verified empty axiom cone.
   - In `run_tests.py:410-425`, `len(cone) == 0` automatically issues a `"Gate 3 Certified"` verdict, and `suite["passed"]` asserts success (`all_fixtures_pass and sla_ok`) without strictly gating on `clean_cone` or verifying that no forbidden axioms occurred.
   - Packaging reflexivity for `kind == "lexlean"` hardcodes `clean_cone = True` and `pa_encodable = True` without evaluating actual kernel probe output.
2. **Scaffolding vs. Chain-Level Honesty Conflict (Gate G2):**
   - The existence of synthetic demonstration packages (`crates/phase6-audit/examples/emit_phase6_ddc_package.rs`) produced package-level `Witnessed` assertions before a live multi-toolchain DDC evaluation was recorded.
   - The monorepo has now executed a triangulated multi-toolchain evaluation (`docs/evidence/current-chain/phase-6/TRIANGULATED_DDC_EVALUATION.md`) across independent toolchains (PRIME, PHASE MIRROR, and tapwire-enterprise-capture), satisfying Gate G2 at the package and chain level while maintaining the mandatory `NOT_EVALUATED` chain posture.
3. **Evidence-Bound Artifact Qualification (PDF p.2 Evidence Rule):**
   - *“A digest identifies content; a theorem name identifies a claim; neither alone proves a specific executable satisfies the claim.”*
   - Proofs must be strictly bound to actual runnable binary/WASM artifacts, verified with negative falsification tests.

---

## 2. Decision & Remediation Protocol

In accordance with industry best practices (NIST SP 800-53 CA/SI, SLSA Level 3, and Kuramoto dual-reporting standards), PRIME adopts the following formal remediation actions:

### Decision 1: Remediate `template/prime-kernel/run_tests.py` to Fail-Closed Verification
1. **Explicit Tri-State Axiom Parsing:**
   Replace the silent fallback in `parse_axioms()` with explicit status classification:
   - `VERIFIED_EMPTY`: Regex strictly confirms `does not depend on any axioms`.
   - `DEPENDS_ON_AXIOMS`: Regex extracts non-empty comma-separated axiom list.
   - `UNPARSED_OR_MALFORMED`: Any unrecognized, empty, or error output raises an explicit error state (`None` or typed exception).
2. **Mandatory Refusal on Unparsed Output:**
   If axiom output is `UNPARSED_OR_MALFORMED`, the test fixture immediately fails:
   ```python
   pa_encodable = False
   clean_cone = False
   gate3 = "Gate 3 Refused: Unparsed or Missing Axiom Evidence"
   all_fixtures_pass = False
   ```
3. **Gate `suite["passed"]` on `clean_cone` and `pa_encodable`:**
   Enforce that a test tier passes *if and only if* `all_fixtures_pass and all_clean_cones and sla_ok`.

### Decision 2: Formalize the Maintainer Response Matrix for All 24 Review Findings
Document the formal disposition for every finding in `prime_technical_review.md` according to §11 of the audit report:
- **Disposition:** `{confirmed, corrected, disputed, intentional simulation, not reachable, superseded}`.
- **Evidence Binding:** Point directly to reproducible commands, machine logs, and verified digests.
- **Independence:** Maintain strict architectural separation between PRIME, external `pirtm-original`, and `PHASE MIRROR`.

### Decision 3: Enforce Continuous Audit Drift Checking (`HG-09` & `R-REPORTING`)
- Integrate `audit-apps` and template cone validation into the local pre-commit and CI verification pipeline.
- Preserve the exact verbatim line:
  > `Current-chain verdict: NOT_EVALUATED. This is not Absent, Claimed, Witnessed, or Impassable.`
  until all ordered gates G1 through G5 are verified and ratified.

---

## 3. Implementation Verification & Traceability

1. **Unit & Harness Gating:**
   - Run `python3 template/prime-kernel/run_tests.py` to confirm negative controls TS-08 (`*.native_decide.ax_*`) and TS-09 (`sorryAx`) refuse certification.
2. **Compliance Fleet Audit:**
   - `cargo run --manifest-path compliance/Cargo.toml --bin xtask audit-apps` must pass cleanly across all 9 apps.
3. **Artifact Integrity:**
   - All generated evidence must remain strictly bounded under `/run/media/multiplic/AGI/prismagi/mount/PRIME/docs/evidence/current-chain/`.

---

## 4. Consequences

- **Positive:** Eliminates silent fail-open vulnerabilities in `prime-kernel` test harnesses; satisfies the critique regarding artifact binding, fail-closed verification, and DDC evidence integrity.
- **Negative:** Any malformed compiler log or transient toolchain output will fail the test suite rather than defaulting to pass. (This is the intended fail-closed security posture).
