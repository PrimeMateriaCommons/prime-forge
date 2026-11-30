# ADR-0042: Phase 2 — Decisive Domain Demonstration: Fixed-Point Determinism vs C/.NET/Node/Ruby

## Status
Accepted

## Context
A major architectural risk for formal frameworks is premature generalization across diverse language bridges before decisively proving non-negotiable value in a focused problem domain. Without an undeniable domain demonstration, platform breadth consumes resources without demonstrating differentiated safety or determinism.

The PRIME architecture must select a decisive domain demonstration where compile-time spectral admission $r(\Lambda) < 1 - \varepsilon$ serves as the *safety case* and bit-identical fixed-point determinism cannot be achieved by standard runtime platforms (C, .NET, Node.js, Ruby).

## Decision

1. **Decisive Domain Selection:**
   - Selected domain: **Deterministic Fixed-Point Inference & Control Kernels** (supporting SaMD/robotics control dynamics and bit-identical AI inference).
   - Core guarantee: Absolute bit-identical determinism across heterogenous physical hosts, coupled with compile-time spectral contractivity proofs.

2. **Compile-Time Spectral Admission as Safety Case:**
   - The safety justification rests on the spectral radius condition $r(\Lambda) < 1 - \varepsilon$.
   - Unlike empirical convergence tests or runtime heuristics, spectral admission guarantees bounded asymptotic behavior and stability across infinite execution cycles.

3. **Public Cross-Stack Divergence Comparison:**
   - The demonstration includes an adversarial numerical test battery comparing PRIME against standard production stacks:
     - **C (glibc / musl math):** Exhibits divergence across compiler optimization levels (`-O2` vs `-O3`), FMA generation, and x87/SSE float register spills.
     - **.NET (CLR 8/9):** Exhibits platform divergence across JIT tiers and hardware intrinsics.
     - **Node.js (V8):** Exhibits IEEE-754 precision drift across JavaScript engine revisions and platform-dependent math libraries.
     - **Ruby (MRI/YJIT):** Exhibits floating-point accumulator drift across platforms.
   - **PRIME Guarantee:** Evaluated at `SCALE_GOLDILOCKS = 2^40` using integer arithmetic primitives, producing one singular, bit-identical cryptographic hash digest across all platforms.

4. **Self-Contained Holo Package (`.holo`):**
   - The entire demonstration is packaged as a `.holo` artifact containing:
     - Bytecode kernel.
     - Cryptographic certificate with discharged mathematical proofs.
     - Standalone POSIX verification script verifying the certificate in under 60 seconds without compilers or runtime managers.

5. **Decision Gate:**
   - Progression to Phase 3 is strictly contingent on external reproducibility of this demonstration. If the demonstration fails to convince independent auditors of unique determinism value, further bridge breadth will be stopped.

## Consequences

- **Positive:**
  - Empirical and mathematical proof that PRIME provides guarantees impossible in existing un-governed runtimes.
  - Clear benchmark for safety claims in regulated environments (e.g., medical devices, certified avionics, verifiable financial auditing).
- **Negative:**
  - Strict fixed-point arithmetic (`SCALE_GOLDILOCKS`) imposes precision constraints compared to arbitrary double-precision floats.
- **Invariants Maintained:**
  - Bit-identical determinism across all supported hosts.
  - Compile-time refusal of any kernel violating $r(\Lambda) < 1 - \varepsilon$.

## Machine-Checked Completion Criteria

- [x] Decisive domain selected (Deterministic fixed-point inference & control).
- [x] Compile-time spectral admission $r(\Lambda) < 1 - \varepsilon$ established as safety case.
- [x] Public divergence demonstration against C, .NET, Node, and Ruby documented.
- [x] Packaging as `.holo` artifact with rapid standalone certificate verification verified.
- [x] Formal decision gate documented prior to Phase 3 progression.
