# ADR-0004: Milestone 4 — Enforcing Stability Ownership via the Sedona Spine and PIRTM

- **Status**: Proposed
- **Date**: 2026-11-27
- **Milestone**: M4 (Version 0.5.0-m4)
- **Scope**: `STABILITY_OWNERSHIP.md`, `sedona-spine/`
- **Deciders**: Stability Governor, Core Runtime Engineers

## Context
`STABILITY_OWNERSHIP.md` establishes that Rust (`pirtm-core-rs` / `SpectralGovernor`) is the sole normative implementation for spectral stability verification (`spectral-small-gain`) across pipelines. Unstable state transitions ($L_\Phi \ge 1.0$) must trigger fail-closed HTTP 403 or build halts.

## Decision
Tie release governance directly to spectral stability gates:
1. **Zero Drift Mandate**: Emitted MLIR sessions and session graphs must draw attributes directly from `pirtm-core-rs` without intermediate reinterpretation.
2. **Gate K Hardening**: Treat unresolved coupling (`#pirtm.unresolved_coupling`) as an immediate release blocker.
3. **Single Ground Truth**: Mathematical justification in Lean 4 provides logical reference, but Rust execution provides operational ground truth. Research tooling in Python/UI is strictly prohibited from issuing safety seals.

## Consequences
- **Positive**: Eliminates silent divergences between theoretical stability proofs and runtime execution.
- **Negative / Residual**: Builds fail closed immediately when spectral bounds are degraded or unproven.
