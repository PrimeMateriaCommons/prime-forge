# ADR-0040: Phase 0 — Foundations, Threat Model & TCB Boundary Declaration

## Status
Accepted

## Context
The PRIME system guarantees contractivity, fixed-point determinism, and governed capability boundaries across heterogeneous target environments. Historically, language bridges and execution wrappers were developed with varying trust assumptions, threatening to dilute the formal claims of the core architecture.

To establish rigorous mathematical grounding, the architecture must formalize the Trusted Computing Base (TCB), publish an exhaustive Threat Model, establish formal semantics for PRIME Intermediate Representation (IR), and specify the certificate schema before further backend code is authored.

## Decision

1. **TCB Boundary Declaration:**
   - **Trusted in TCB:**
     - The Independent Certificate Checker.
     - The Formal PRIME IR Semantics (`SCALE_GOLDILOCKS = 2^40`).
     - Mathematical proofs verified by the formal Lean 4 kernel.
   - **Untrusted (Outside TCB):**
     - All code generators and optimizing compilers (including `prime-rustc`).
     - Language frontends and code transpilers.
     - All language bridges and foreign host interfaces.
   - **Conditionally Trusted:**
     - Runtime safety monitors (PWEH, WardMonitor) under explicitly declared host assumptions (W^X memory protection, uncompromised OS scheduler).

2. **Threat Model:**
   - **Actors:**
     - *Untrusted App Author:* Submits arbitrary code and candidate certificates.
     - *Host Operator:* Provides execution environment; may run adversarial bridges.
     - *Independent Auditor / Consumer:* Validates certificates standalone using only the small TCB checker.
   - **Privilege Strata:**
     - `Prime` stratum: Fully verified, contractive, non-escaping pure computations.
     - `Ward` stratum: Sandboxed capability-governed operations with monitored bounds.
     - `Bot` stratum: External host calls and unverified I/O subject to strict monotonic budgets.
   - **Out-of-Scope:**
     - Physical hardware faults, microarchitectural side-channels, and direct host OS kernel subversion.

3. **PRIME IR Formal Semantics:**
   - Arithmetic: Fixed-point operations scaled at `SCALE_GOLDILOCKS = 2^40` (40-bit fractional precision). All arithmetic is saturated or fails closed on unadmitted overflow.
   - Memory Model: Hermetic linear memory with bounded allocations; no arbitrary raw pointer arithmetic across strata.
   - Stratum Rules & `ValidCall`: Invocations from high-trust to low-trust strata require explicit capability tokens; reverse invocations must pass through contractivity verification gates.

4. **Certificate Format v0:**
   - Schema fields:
     - `format_version`: `"uor/prime-cert/v0"`
     - `artifact_hash`: BLAKE3 digest of the target binary.
     - `ir_hash`: BLAKE3 digest of the PRIME IR code.
     - `source_cone_hash`: Content-addressed hash of the verified source cone.
     - `host_assumptions`: Array of declared operational assumptions (e.g., `["no_rwx", "monotonic_clock"]`).
     - `stratum`: Target privilege level (`"prime" | "ward" | "bot"`).
     - `discharged_obligations`: Array of mathematical lemmas proved.
     - `checker_verdict`: Boolean acceptance witnessed by the TCB checker.

5. **`bot`-Stratum Budget:**
   - Host interactions must be declared with a finite integer budget. Any assignment exceeding its `bot` invocation quota is rejected by the feasibility oracle at compile time.

## Consequences

- **Positive:**
  - Complete clarity on what is proved versus what is assumed.
  - Third-party reviewers can audit safety guarantees from specifications alone without trusting compilation pipelines.
  - TCB is strictly contained, preventing silent expansion.
- **Negative:**
  - Unverified host integrations must be explicitly modeled and budgeted, adding design overhead to bridge developers.
- **Invariants Maintained:**
  - Contractivity bounds are never weakened by host assumptions.
  - Untrusted components cannot emit artifacts that bypass independent certificate checks.

## Machine-Checked Completion Criteria

- [x] Threat model published and reviewable with explicit privilege boundaries.
- [x] TCB declaration rigorously delineates trusted checker from untrusted bridges.
- [x] PRIME IR semantics specify `SCALE_GOLDILOCKS = 2^40` and error fail-closed semantics.
- [x] Certificate format v0 schema documented.
- [x] `bot`-stratum budget accounting formally defined.
