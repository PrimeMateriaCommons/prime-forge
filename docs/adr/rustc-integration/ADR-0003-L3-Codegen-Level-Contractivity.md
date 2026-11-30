# ADR-0003 — L3: Rustc Integration — Codegen-Level Contractivity

| Field        | Value                                                        |
|--------------|--------------------------------------------------------------|
| **ID**       | ADR-0003                                                     |
| **Layer**    | L3 — Codegen-Level Contractivity                             |
| **Status**   | Accepted (implementation pending PIRTM preconditions)        |
| **Date**     | 2026-11-29                                                   |
| **Authors**  | PRIME Engineering                                            |
| **Deciders** | Architecture Review / Qortara Governance                     |
| **Depends on** | L2 (ADR-0002) complete; PIRTM Lean proof core; Sentinel Gate correctness; MIR-to-gate lowering |

---

## Context and Problem Statement

L1 and L2 address the *axiomatic surface*: which Lean theorems does the Rust code claim to implement, and what cone does that claim admit? They say nothing about the *runtime behaviour* of the Rust code itself.

PRIME's correctness model includes a second, independent verification surface: **contractivity**. A tensor operator `G` acting on a Hilbert space is contractive if `‖G‖₁ < 1`. This is a property of the Rust code's numeric/tensor computations, not of any cited Lean theorem. It must be checked on the *lowered* representation of the Rust program — after Rust's MIR (Mid-level Intermediate Representation) has been lowered to PIRTM's MLIR dialect — because that is the form that the Sentinel Gate was designed to check.

The question is: **how should contractivity be checked on Rust code at or near codegen time, using PRIME's existing Sentinel Gate, without permanently coupling the verifier to rustc nightly internals?**

---

## Decision Drivers

- **Correctness surface independence** — Contractivity is not implied by L1/L2 and must be established separately.
- **Reuse of PIRTM infrastructure** — The Sentinel Gate (`‖G‖₁ < 1` checker) is already defined in PIRTM's Lean proof core. L3 must invoke it, not re-implement it.
- **Explicit trust boundary** — The MIR-to-MLIR lowering is a PRIME-side artefact not covered by LexLean's or PrismPM's audits. This residual must be declared, not silently assumed.
- **Nightly isolation** — L3 requires a nightly `rustc-dev` host (for MIR access via `rustc_driver`). This coupling must be isolated so that stable Rust builds are unaffected.
- **Differential testability** — The lowering's correctness must be established by differential test against the Gate, not by a Lean proof of the lowering itself.

---

## Considered Options

1. **Standalone MIR-dump + offline MLIR lowering** — Use `rustc --emit=mir` to dump MIR, then lower to MLIR in a separate process. No `rustc-dev` dependency at build time; lowering runs as a post-build step.
2. **`rustc_codegen_pirtm` — a custom codegen backend** — Implements `rustc_codegen_ssa` traits; runs MIR-to-MLIR lowering inside rustc at codegen. Requires nightly `rustc-dev`.
3. **LLVM-IR–level analysis** — Analyse the LLVM IR produced by stable `rustc --emit=llvm-ir`. No `rustc-dev` dependency; but LLVM IR is further from the source semantics and harder to map back to PIRTM's gate model.
4. **Source-level attribute annotation + offline model extraction** — Annotate functions with tensor signatures; extract a gate model from annotations alone, without touching MIR or LLVM IR. Coarsest approximation; highest false-negative rate.

---

## Decision Outcome

**Chosen: Option 2 as the target, with Option 1 as the incremental delivery path.**

**Phase 3a (deliverable now):** Implement MIR-dump + offline MLIR lowering (Option 1). This requires no `rustc-dev` and can be integrated into the CI pipeline immediately. It is the basis for the differential test suite that establishes the lowering's correctness.

**Phase 3b (deliverable after PIRTM preconditions close):** Graduate to `rustc_codegen_pirtm` (Option 2). This runs the Sentinel Gate inline at codegen, producing a contractivity verdict as part of `cargo build`. The Phase 3a differential test suite becomes the regression suite for the codegen backend.

### Rationale

Option 1 delivers the Sentinel Gate integration without blocking on `rustc-dev` availability and without coupling stable builds to nightly. The differential test suite it produces is independently valuable and directly reusable in Phase 3b. Option 3 (LLVM IR) is feasible but loses the structural information that PIRTM's gate model needs (tensor dimensions, composition structure). Option 4 is insufficient for production-grade verification.

The two-phase delivery makes the PIRTM-side preconditions the gating condition for L3b, not for L3 as a whole.

### Consequences

**Positive:**
- Sentinel Gate integration is deliverable without blocking on nightly `rustc-dev`.
- Trust boundary is explicit: the MIR-to-MLIR lowering is a declared PRIME-side residual, not an audited artefact.
- The differential test suite (Phase 3a) validates the lowering before the codegen backend exists.
- Phase 3b (the codegen backend) is a contained upgrade; the verifier, Sentinel Gate, and differential test suite are unchanged.

**Negative / Risks:**
- Phase 3a (MIR dump) requires `rustc --emit=mir`, which is stable but produces a human-readable text format, not a stable machine-readable API. Format changes across Rust editions are a maintenance risk.
- Phase 3b requires nightly `rustc-dev`. Nightly APIs are unstable; the codegen backend must pin to a tested nightly and document the upgrade procedure.
- MIR-to-MLIR lowering correctness is established by differential test, not by proof. This is an irreducible residual; it must appear in PRIME's trust record.

---

## Implementation Specification

### Phase 3a — MIR dump + offline lowering

```
cargo build --release
  └─▶ rustc --emit=mir  →  target/mir/<crate>.mir  (stable rustc)
cargo xtask sentinel-gate
  ├─▶ prime-mir-lower: MIR text → PIRTM MLIR dialect (prime-side lowering)
  ├─▶ pirtm-sentinel: run Sentinel Gate on MLIR  →  gate_verdict.json
  │     gate_verdict = { "operator": "G", "norm_1": 0.87, "contractive": true }
  └─▶ write evidence/sentinel-gate.json
```

### Phase 3b — `rustc_codegen_pirtm` codegen backend

```
RUSTFLAGS="-Z codegen-backend=pirtm" cargo +nightly build --release
  └─▶ rustc_codegen_pirtm:
        ├─▶ lower MIR → PIRTM MLIR (same logic as Phase 3a lowering)
        ├─▶ invoke Sentinel Gate inline
        ├─▶ if gate fails → compilation error with structured diagnostic
        └─▶ embed gate_verdict in .prism-contractivity ELF/Mach-O section
```

### `.prism-contractivity` section format

```json
{
  "format": "prism/contractivity/1",
  "crate": "prime-dispatch",
  "version": "0.3.1",
  "rustc_channel": "nightly-2026-11-29",
  "gate_verdict": {
    "operator": "G",
    "norm_1": 0.87,
    "contractive": true,
    "sentinel_gate_version": "0.9.1"
  },
  "lowering_residual": "MIR-to-MLIR lowering is a PRIME-side trust point; correctness established by differential test suite prime-mir-lower-tests v0.3.0, not by Lean proof.",
  "phase": "3a"
}
```

### Differential test protocol (Phase 3a gate)

| Test class | Description |
|------------|-------------|
| Golden gate tests | Known-contractive and known-non-contractive operators; lowering must reproduce Gate verdict |
| Regression tests | Any operator that caused a Phase 3a verdict change must be added as a golden case |
| Norm perturbation | Perturb operator coefficients; gate verdict must track `‖G‖₁ < 1` monotonically |

### Deliverables

| Artifact | Description | Phase |
|----------|-------------|-------|
| `crates/prime-mir-lower/` | MIR text → PIRTM MLIR lowering library | 3a |
| `crates/prime-sentinel-xtask/` | xtask: invokes lowering + Sentinel Gate | 3a |
| `evidence/sentinel-gate.json` | Per-build contractivity evidence | 3a |
| `crates/rustc_codegen_pirtm/` | Nightly codegen backend | 3b |
| `.prism-contractivity` section | In-binary gate verdict | 3b |
| Differential test suite | Regression suite for the lowering | 3a |

---

## Preconditions

| Precondition | Status | Gating Phase |
|---|---|---|
| PIRTM Lean proof core | Required | 3a + 3b |
| Sentinel Gate correctness (Lean proof) | Required | 3a + 3b |
| MIR-to-gate lowering design | **In progress** | 3a |
| Nightly `rustc-dev` host | Required | 3b only |
| Phase 3a differential test suite | **Not yet built** | Prerequisite for 3b |
| L2 (ADR-0002) complete | Required | 3b (for unified section embedding) |

---

## Trust Boundary Declaration

> **The MIR-to-MLIR lowering is a PRIME-side trust point.** It is not covered by LexLean's audit, PrismPM's audit, or the four-party audit structure. Its correctness is established by the differential test suite (Phase 3a) and must be declared as a residual in PRIME's trust record. The Sentinel Gate's correctness is a PIRTM-side claim, separately established by PIRTM's Lean proof core.

> **LexLean audits the Lean theorem. PrismPM audits the Lean proof. Neither audits the MIR-to-MLIR lowering.**

---

## Governance

- Changes to the Sentinel Gate version require re-running the differential test suite and updating the `sentinel_gate_version` field.
- Changes to the MIR-to-MLIR lowering logic require a new entry in PRIME's trust record.
- Upgrading the pinned nightly `rustc-dev` is a **protected operation** (codegen backend compatibility must be re-verified).
- `NOT_EVALUATED` current-chain verdict is **not changed** by L3.

---

## Related Decisions

- ADR-0001 (L1): citation surface; independent of contractivity.
- ADR-0002 (L2): cone surface; independent of contractivity.
- ADR-0004 (L4): combines cone (L1+L2) and contractivity (L3) at codegen. Deferred until L3 is stable and T3 closes.
