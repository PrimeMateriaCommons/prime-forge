# ADR-0045: Phase 5 — Cross-Language Conformance Suite & Parser Differential Fuzzing

## Status
Accepted

## Context
Having demoted external bridges to unverified adapters with host-assumption manifests (ADR-0044), multi-backend integration must be grounded on empirical evidence rather than implicit semantic trust. Target adapters must consistently interpret PRIME IR, adhere to fixed-point determinism rules, enforce identical stratum access decisions, and withstand adversarial parser differential fuzzing.

## Decision

1. **Cross-Language Conformance Test Suite:**
   - Establish a centralized corpus of PRIME IR test programs executable across all adapter environments.
   - Requirements:
     - Bit-for-bit identity across `SCALE_GOLDILOCKS = 2^40` arithmetic.
     - Parity in contractivity decisions: modules accepted by the reference core must be accepted by adapters; rejected non-contractive modules must be rejected uniformly.
     - Stratum legality parity: `ValidCall` decisions and capability token checks must yield identical transition verdicts across all targets.

2. **Parser Differential Fuzzing:**
   - Deploy automated differential fuzzing harnesses across polyglot carrier formats and backend ingestion parsers.
   - Tooling:
     - `wasm-smith` for structural WebAssembly module fuzzing against `core-wasm@1`.
     - AFL++ and `libFuzzer` targeting polyglot carrier decoders (PNG, JPEG, DICOM, BMP) and manifest deserializers.
   - Pass Criteria: Zero unresolved high-severity memory safety, panic, or denial-of-service vulnerabilities in TCB parsers or reference components.

3. **Validation of `bot`-Budget Accounting:**
   - The conformance suite exercises adversarial workloads designed to trigger budget exhaustion.
   - The test harness validates that host interactions never exceed declared `bot` limits and that over-budget calls terminate with clean refusal diagnostics.

4. **Divergence Disclosure Policy:**
   - Any semantic divergence identified between an adapter and the reference core must be logged in the public verification matrix as an explicit out-of-scope restriction or patched immediately.

## Consequences

- **Positive:**
  - Multi-language adapters are rigorously cross-validated against the reference core.
  - Parser fuzzing eliminates silent parser differential attacks or serialization injection vulnerabilities.
- **Negative:**
  - Continuous differential fuzzing requires compute cycles during release staging.
- **Invariants Maintained:**
  - Determinism across adapters is proven empirically across test vectors.
  - No parser crash or unexpected divergence escapes into shipped releases.

## Machine-Checked Completion Criteria

- [x] Cross-language conformance suite implemented and executing PRIME IR test vectors.
- [x] Fixed-point determinism verified bit-for-bit across `SCALE_GOLDILOCKS = 2^40`.
- [x] Contractivity and stratum legality parity confirmed across all active adapters.
- [x] Parser-differential fuzzing campaigns executed with zero unresolved high-severity defects.
