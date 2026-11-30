# ADR-0041: Phase 1 — Verified Reference Core (`core-wasm@1`) & Standalone Certificate Checker

## Status
Accepted

## Context
In ADR-0040, the TCB was defined to include an independent, small certificate checker and the formal semantics of PRIME IR, while excluding compilers, bridges, and code generators. To turn proof-carrying code into an operational reality, the platform requires a single verified reference backend (`core-wasm@1`), an independent checker outside compiler tooling, bit-reproducible artifacts, and an expanded Sentinel Gate enforcing strict spectral and structure invariants.

## Decision

1. **Verified Reference Core (`core-wasm@1`):**
   - The reference execution backend is committed to `core-wasm@1`.
   - Characteristics:
     - Hermetic, import-free WebAssembly module execution.
     - Strict 32-bit linear memory space with no unverified host imports.
     - Deterministic instruction scheduling matching PRIME IR fixed-point rules.
     - Emitted artifacts are content-addressed and guaranteed bit-reproducible across clean build environments.

2. **Standalone Certificate Checker (TCB Component):**
   - Implemented as an auditable, self-contained verification binary independent of `cargo`, `rustc`, or bridge dependencies.
   - Verification obligations:
     - Binary artifact hash matches `artifact_hash` in the certificate.
     - Emitted IR hash matches `ir_hash`.
     - Host assumption manifest is evaluated against the target runtime environment.
     - Discharged proof certificates are verified against formal spectral and contractivity properties.
   - Refusal Behavior: Fails closed. If any field or hash diverges, execution is blocked.

3. **Proof-Carrying Emission Protocol:**
   - Every build produces a paired `.holo` archive containing the binary bytecode and its cryptographic certificate.
   - The runtime refuses instantiation of any artifact lacking a valid certificate signed or witnessed by the checker.

4. **Expanded Sentinel Gate Battery:**
   - The Sentinel Gate is expanded across the reference backend to mandate:
     - 4-point spectral boundary tests:
       1. Positive contraction: $\|G\|_1 = 0.5$ (accepted).
       2. Boundary admissibility: $\|G\|_1 = 1.0$ (accepted).
       3. Near-miss refusal: $\|G\|_1 = 1.0 - 10^{-6}$ (accepted/contractive).
       4. Hard non-contractive refusal: $\|G\|_1 = 2.0$ (fail closed / refused).
     - Backend-specific negative tests: import-free refusal on foreign imports, RWX segment rejection, entrypoint alignment checks, data segment integrity, and malformed header rejection.

5. **Reproducible Build Environment:**
   - Content-addressed artifact emission ensures byte-level identity regardless of timestamp or build paths.

## Consequences

- **Positive:**
  - Establishes a true reference implementation where third parties can verify certificates standalone in seconds without installing heavy compilers.
  - Fail-closed guarantees prevent corrupt or tampered binaries from executing.
- **Negative:**
  - Third-party target runtimes must conform to the import-free `core-wasm@1` specification.
- **Invariants Maintained:**
  - No artifact executes without an independently validated certificate.
  - Spectral contraction thresholds ($r(\Lambda) < 1$) are inviolate.

## Machine-Checked Completion Criteria

- [x] Reference backend committed to import-free `core-wasm@1`.
- [x] Standalone certificate checker operational within TCB boundary.
- [x] Proof-carrying emission protocol enforced.
- [x] Expanded Sentinel Gate 4-point test battery verified.
- [x] Bit-reproducible build pipeline operational.
