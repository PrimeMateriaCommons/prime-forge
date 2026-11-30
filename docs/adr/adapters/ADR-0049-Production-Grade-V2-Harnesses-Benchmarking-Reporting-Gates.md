# ADR-0049: Production-Grade V2 Component Test Harnesses, Benchmarking, Automated Reporting & Gates G1/G2 Integration

## Status
Proposed (Targeting PRIME V2 Components: PIRTM v2, LexLean v2, PrismPM v2)

## Context
The PRIME bootstrap chain currently has an evaluation record through Phase 6 (`Claimed` fixed point under 3 contiguous iterations, host class `host-class-test`) and a content-addressed Phase 7 federation package (Gate G3 Met). However, two fundamental gates remain unmet at the chain level:
- **Gate G2 (Witnessed Phase 6 / DDC):** The current Phase 6 verdict is `Claimed`, subject to the declared residual assumption of non-injection (the Thompson compiler injection residual). True witnessing requires Diverse Double-Compilation (DDC) verification across independent toolchains.
- **Gate G1 (Governance Owner Signoff):** No verified external human governance authorization exists. In-repo artificial governance signoffs were rightfully removed to uphold the honest reporting standard:
  > **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

Furthermore, while [`PRIME`](file:///run/media/multiplic/AGI/prismagi/mount/PRIME) contains extensive unit tests and Kani/Criterion gates, it lacks the end-to-end multi-suite automation, stress scaling benchmarks, and automated human-readable reporting proven in [`kuramoto-protocol-r3`](file:///run/media/multiplic/AGI/prismagi/mount/SUBSYSTEMS/kuramoto-protocol-r3) (`run_tests.py`, dual timestamped JSON/Markdown reports, `$GITHUB_STEP_SUMMARY`, and sticky PR commentary). Finally, the 22 monorepo adapters under [`adapters/`](file:///run/media/multiplic/AGI/prismagi/mount/PRIME/adapters/) must be consolidated and validated against ADR-0048 (`HG-01` through `HG-10`).

## Decision

We decide to adopt and standardize the following production-grade test harness, benchmarking, reporting, and gate-resolution architecture across the V2 components:

### 1. Unified Multi-Suite Verification Engine & Dual Reporting (kuramoto-protocol-r3 Standard)
- Implement an automated test runner script ([`run_tests.py`](file:///run/media/multiplic/AGI/prismagi/mount/PRIME/run_tests.py)) that coordinates:
  1. Fast syntax, formatting, and linter gates (`cargo check`, `cargo clippy -D warnings`, `lexlean format --check`).
  2. V2 Component Unit and Integration suites (`crates/pirtm`, `crates/phase6-audit`, `crates/phase7-federation`, `crates/prime-core`).
  3. Formal Lean 4 Kernel and LexLean verification (`lake build`, zero-sorry kernel check).
  4. PrismPM manifest, integrity, and package schema verification (`prismpm verify`).
  5. Bounded model checking via Kani verifier (`scripts/run-kani-gate.sh`).
  6. Differential replay identity gate (`scripts/run-replay-gate.sh`).
  7. Documentation link and drift gate (`scripts/run-docs-gate.sh`).
  8. Harness gate self-tests (8 automated meta-test suites).
- **Automated Dual Emission:**
  - Structured machine-readable JSON: `reports/test_report_<timestamp>.json` and `reports/test_report_latest.json`.
  - Human-readable GitHub Flavored Markdown: `reports/TEST_REPORT_<timestamp>.md` and `reports/TEST_REPORT_LATEST.md`.
  - Direct pipeline integration: Automatic publishing to `$GITHUB_STEP_SUMMARY` and updating the sticky PR comment via `scripts/sticky-comment.mjs`.

### 2. High-Oscillator & Scaling Stress Benchmarks
- Expand the Criterion performance gate with a system-level stress benchmark suite (`benches/benchmark_prime_scaling.py`):
  - Measures execution latency, memory pressure, and throughput under extreme loads (e.g. 100k+ PIRTM instruction cycles, complex proof graph elaboration in LexLean, deep dependency graphs in PrismPM).
  - Emits dedicated timestamped stress benchmark artifacts (`reports/STRESS_BENCHMARK_<timestamp>.md` and `reports/STRESS_BENCHMARK_LATEST.md`).

### 3. Advance Toward Gate G2: Diverse Double-Compilation (DDC) Witness Harness
- Implement `crates/phase6-audit/src/ddc.rs` and `scripts/run-ddc-witness.sh`:
  - Utilizes two disjoint compiler toolchains:
    - **Toolchain Alpha:** Standard upstream Rust (`rustc` LLVM backend) + Lean 4 C-emitter / Clang.
    - **Toolchain Beta:** Diverse alternative compiler toolchain (e.g. `mrustc` / Cranelift backend or hermetic GCC gccrs bootstrap).
  - Compiles the V2 bootstrap loop through both paths to enable comparing semantic identity or byte equivalence of intermediate and final binaries.
  - Specifies the mechanism to advance toward Gate G2; when executed and verified, an agreement run provides the evidentiary basis to address the declared Thompson compiler injection residual, which is necessary before Phase 6 can be promoted from `Claimed` to `Witnessed`.

### 4. Gate G1 Formulation: Off-Chain Human Governance Signoff Protocol
- Formalize `docs/governance/GATE_G1_GOVERNANCE_PROTOCOL.md`:
  - Specifies the review procedure and cryptographic attestation requirements for an eventual named human governance owner.
  - Requires $M$-of-$N$ sovereign trustee signatures (Ed25519) over an immutable cryptographic attestation manifest:
    $$\text{Attestation} = \mathcal{H}\left(\text{git\_commit} \parallel \text{phase6\_package\_digest} \parallel \text{phase7\_package\_digest} \parallel \text{harness\_report\_digest}\right)$$
  - Validated on-chain by `phase7-verify` when an actual signed attestation is submitted. Specifies the protocol; does not constitute governance authorization itself.

### 5. Monorepo Adapter Consolidation Roadmap (ADR-0048 Alignment)
- Establishes the audit roadmap for the 22 candidate adapters in [`adapters/`](file:///run/media/multiplic/AGI/prismagi/mount/PRIME/adapters/) under the continuous audit standard:
  - Each candidate adapter must be brought into compliance with certified reference-core bindings and pass audit gates `HG-01` through `HG-10`.
  - Continuous audit log [`adapters/MACHINE-GENERATED-ADAPTERS-AUDIT-LOG.md`](file:///run/media/multiplic/AGI/prismagi/mount/PRIME/adapters/MACHINE-GENERATED-ADAPTERS-AUDIT-LOG.md) must be machine-verified by CI before any candidate can be marked as consolidated.

## Invariants Maintained

1. **Preserved Line Mandatory:** All generated test reports and ledgers must carry verbatim:
   > **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**
2. **Strict Honest Reporting:** No crossing or witnessed state can be claimed until G1 (human governance) and G2 (DDC witness) are mathematically and cryptographically ratified.
3. **Reproducibility & Content Addressing:** All packages, reports, and benchmarks must be content-addressed by their cryptographic digest (`sha256`).

## Consequences

### Positive
- Unified, developer-friendly local and CI/CD verification with instant human-readable reports and summaries.
- Clear mathematical and operational pathway to fulfill Gates G1 and G2.
- Full fleet alignment of adapters with production audit standards.

### Negative / Trade-offs
- DDC witness execution requires multi-toolchain container setup and increased CI compilation time.
- Off-chain human governance signoff introduces intentional out-of-band operational latency.
