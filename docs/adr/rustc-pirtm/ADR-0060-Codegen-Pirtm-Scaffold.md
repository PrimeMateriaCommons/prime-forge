# ADR-0060: Phase S4 — `rustc_codegen_pirtm` Scaffold

| Field | Value |
|-------|-------|
| **ID** | ADR-0060 |
| **Status** | Accepted |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0003 (L3) — delivers the Phase 3b scaffold |
| **Related** | ADR-0056, ADR-0058, ADR-0059 |

---

## Context

ADR-0056 condition 4 requires a `rustc_codegen_pirtm` scaffold that builds,
reports `--version`, and performs no codegen, before any L3 implementation
begins. This ADR records that scaffold.

---

## Decision

`crates/rustc_codegen_pirtm/` exists as a **dylib scaffold** with:

| Element | Value |
|---------|-------|
| Crate type | `dylib` (codegen backend ABI) |
| Toolchain | `nightly-2026-09-17` (ADR-0058 S3), pinned in its own `rust-toolchain.toml` |
| Workspace | Its own `[workspace]` — excluded from prime-forge so the stable channel is not resolved |
| Codegen | **None.** No `rustc_codegen_ssa` impl; that is Phase T |
| Seam | `pirtm_gate_verdict(FixedPointScalar) -> SpectralVerdict` |

The seam delegates to `prime_core::sentinel::SentinelGate`, so the scaffold
exercises the real Gate rather than a stub. Tests cover the contractive,
boundary, and expansive cases.

### Why its own workspace

A nested crate inside the prime-forge workspace would inherit the workspace's
stable channel and silently build against the wrong rustc. Excluding it and
giving it its own `[workspace]` makes the nightly pin load-bearing.

---

## Consequences

**Positive:** condition 4 is met; the backend has a tested seam to the Gate; a
nightly upgrade is a one-line change in two files.

**Negative:** the crate is outside the main workspace, so `cargo check
--workspace` does not cover it; CI must build it explicitly.

**Neutral:** no codegen; L3 remains blocked on Phase T.

---

## Compliance

- ADR-0056 condition 4: satisfied.
- ADR-0003 Phase 3b: scaffold delivered, implementation deferred to Phase T.
- Cross-phase Invariant 3: satisfied — no verdict change.