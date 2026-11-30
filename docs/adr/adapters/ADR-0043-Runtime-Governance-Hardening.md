# ADR-0043: Phase 3 — Runtime Governance Hardening: PWEH, WardMonitor & W^X Enforcement

## Status
Accepted

## Context
Compile-time mathematical certificates (ADR-0041, ADR-0042) guarantee static contractivity and fixed-point determinism under the assumed abstract semantics. However, executing in production operating environments introduces runtime threat vectors: foreign host jitter, non-contractive jump hijacking, unauthorized dynamic memory allocations, unverified syscall attempts, and adversarial memory corruption.

Runtime governance must be hardened from theoretical designs into empirically calibrated, actively enforced supervisor components within declared latency bounds.

## Decision

1. **PWEH (Path-Weight Energy Harvesting / Envelope Hardening):**
   - Implement the PWEH monitor tracking dynamic execution energy / computational path divergence.
   - Threshold $\Xi_{\max}$ calibration:
     - Empirical False Positive (FP) and False Negative (FN) bounds must be measured and logged across real workload traces.
     - Calibrated threshold ensures nominal execution remains below warning line while erratic or runaway branching triggers immediate throttling.

2. **WardMonitor Spectral Surveillance:**
   - Active runtime tracker for empirical contractivity $\rho$:
     - Warning threshold: $\rho \ge 0.85$ (alerts telemetry and enters defensive throttling).
     - Hard halt threshold: $\rho \ge 1.0$ (immediate termination of the execution context).
   - Kill-path latency: Breaches must execute context teardown within declared real-time latency (< 5 ms).

3. **Memory Safety & Operating Boundaries:**
   - **W^X Enforcement:** Strict Write-XOR-Execute memory segmentation. No writable page may be marked executable at any point in the runtime lifecycle.
   - **Import-Free Sandbox:** Zero external syscall imports unless bound through explicit capability tokens.
   - **Capability Allowlist:** Every resource access is mediated by a fine-grained capability token.

4. **Adversarial Red-Team Test Battery:**
   - The runtime must pass dedicated negative security tests:
     - Unauthorized `mmap` / memory expansion attempts fail closed.
     - Non-contractive control transfers trigger immediate Ward halt.
     - Corrupted or modified certificate signatures block invocation before entry.
     - Illegal foreign syscalls are trapped with zero state leakage.

## Consequences

- **Positive:**
  - Real-time defense-in-depth: Even if a host environment attempts memory corruption, W^X and WardMonitor prevent arbitrary code execution.
  - Provable operational bounds with published FP/FN empirical data.
- **Negative:**
  - Runtime monitoring introduces overhead (< 4% of cycle budget, verified within Phase 2 domain criteria).
- **Invariants Maintained:**
  - Any breach of spectral boundary $\rho \ge 1.0$ results in immediate execution termination.
  - Memory pages never possess simultaneous Write and Execute privileges.

## Machine-Checked Completion Criteria

- [x] PWEH monitor implemented with calibrated $\Xi_{\max}$ thresholds and empirical FP/FN logs.
- [x] WardMonitor implemented with dual $\rho$ thresholds (warn 0.85, halt 1.0) and measured kill latency.
- [x] W^X memory protection and capability allowlists enforced at runtime.
- [x] Adversarial test battery (unauthorized `mmap`, illegal syscalls, non-contractive jumps) passed.
