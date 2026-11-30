# ADR-0001 — L1: Rustc Integration — Citation Surface

| Field        | Value                                           |
|--------------|-------------------------------------------------|
| **ID**       | ADR-0001                                        |
| **Layer**    | L1 — Citation Surface                           |
| **Status**   | Accepted                                        |
| **Date**     | 2026-11-29                                      |
| **Authors**  | PRIME Engineering                               |
| **Deciders** | Architecture Review / Qortara Governance        |
| **Supersedes** | —                                             |

---

## Context and Problem Statement

Rust's type system does not carry formal Lean proofs. A Rust binary compiled from PRIME sources may implement logic corresponding to a verified Lean theorem, but the binary itself is agnostic to that correspondence. Without an explicit, machine-readable citation mechanism, there is no way to audit which Rust symbols are backed by which Lean attestations, nor to detect when a Lean theorem's cone changes without a corresponding update to the Rust caller.

The question is: **how should a Rust function declare that it is an implementation of a Lean theorem, and how should that claim be verifiable without coupling the verifier to rustc internals?**

---

## Decision Drivers

- **Auditability** — The citation must be human- and machine-readable from the compiled artifact.
- **Compiler independence** — The mechanism must not depend on rustc internals, nightly features, or MIR introspection. L1 is intentionally a *surface-level* claim.
- **Incremental adoption** — Any Rust crate must be able to adopt the attribute without modifying its build toolchain.
- **Honest residuals** — When a cited theorem's formal closure is incomplete (T3 partial), the citation must be visibly marked `provisional`, not silently elided.
- **Qortara governance** — Changes to the admitted cone in a crate's `README` are protected operations; the mechanism must make cone changes detectable.

---

## Considered Options

1. **Custom procedural macro writing to a JSON sidecar file** — crate-level, build-time only; not embedded in binary.
2. **ELF/Mach-O custom section `.prism-citations`** — citation embedded in binary; verifiable without source or build artifacts.
3. **Cargo metadata extension via `[package.metadata]`** — crate-level, not function-level; not in binary.
4. **Doc-comment structured attributes** — human-readable only; no machine-readable binary artifact.

---

## Decision Outcome

**Chosen: Option 2 — ELF/Mach-O custom section `.prism-citations`, written by a procedural macro `#[lean_certified]`.**

The citation is embedded in the compiled binary as a custom section. An external verifier tool (`prime-cite-verify`) reads the section, resolves each citation against a local content-addressed attestation store, and emits a structured verdict.

### Rationale

A binary-embedded citation is the strongest artifact: it survives stripping of debug symbols, persists through link-time optimization, and is auditable from the binary alone. No source code or build system is required at verification time. This is consistent with Phase 7's audit philosophy — verification is against the artifact, not the build script.

Options 1 and 3 are build-time only and cannot be verified from a shipped binary. Option 4 is not machine-readable.

### Consequences

**Positive:**
- Citation is verifiable from the compiled binary alone.
- No change to rustc, Cargo, or the standard Lean toolchain is required.
- `citation_status: provisional` makes the residual from incomplete T3 closure visible in every audit.
- The verifier is a small, auditable Rust binary with no rustc-internal dependencies.

**Negative / Risks:**
- The `.prism-citations` section is not natively understood by any existing binary analysis tool; custom tooling is required.
- T3's Artifact 1 and Artifact 3 closure being partial means all initial citations carry `citation_status: provisional`. This is accurate but may cause confusion if not documented clearly.
- The verifier must be kept in sync with the attestation format (`phase7/package/1`); version skew is a future maintenance risk.

---

## Implementation Specification

### Attribute schema

```rust
#[lean_certified(
    path       = "PRIME/kernel/lean/TextRequest.lex.tex",
    theorem    = "TextRequest.dispatch",
    attestation = "blake3:d3d4958c…",
    cone       = ["propext", "Quot.sound", "Classical.choice"],
    citation_status = "provisional"   // required when T3 Artifact 1/3 not fully closed
)]
pub fn dispatch(input: &[u8]) -> Vec<u8> { … }
```

### Binary section format

```json
{
  "format": "prism/citations/1",
  "citations": [
    {
      "symbol": "dispatch",
      "crate": "prime-dispatch",
      "path": "PRIME/kernel/lean/TextRequest.lex.tex",
      "theorem": "TextRequest.dispatch",
      "attestation": "blake3:d3d4958c…",
      "cone": ["propext", "Quot.sound", "Classical.choice"],
      "citation_status": "provisional"
    }
  ]
}
```

### Verifier verdicts

| Condition | Verdict |
|-----------|---------|
| Attestation found, cone matches, status `established` | `VERIFIED` |
| Attestation found, cone matches, status `provisional` | `PROVISIONAL` |
| Attestation found, cone mismatch | `CONE_MISMATCH` |
| Attestation not found in store | `ATTESTATION_NOT_FOUND` |
| Section absent | `NO_CITATIONS` |

### Deliverables

| Artifact | Description |
|----------|-------------|
| `crates/prime-cite-attr/` | Procedural macro crate for `#[lean_certified]` |
| `crates/prime-cite-verify/` | Verifier binary; reads `.prism-citations`, resolves attestations |
| `evidence/citations/` | Local content-addressed attestation store (keyed by `blake3:…`) |
| `docs/citations-format.md` | Schema documentation |

---

## Preconditions

| Precondition | Status | Consequence if unmet |
|---|---|---|
| T3 Artifact 1 (Lean theorem) | Partial | Citations carry `citation_status: provisional` |
| T3 Artifact 3 (coverage argument) | Partial | Same |
| Phase 7 attestation format (`phase7/package/1`) | Satisfied | Used as the citation's attestation reference |
| Verifier tool | **Not yet built** | L1 not usable until delivered |
| Local attestation store | **Not yet built** | Verifier cannot resolve citations |

---

## Trust Boundary Declaration

> **L1 is a declaration layer.** The `#[lean_certified]` attribute and the `.prism-citations` section are inert at runtime. They make a machine-readable claim; they do not enforce it. Enforcement is the verifier's responsibility. Any Rust binary that carries a `citation_status: established` citation to a theorem whose T3 closure is incomplete is making a false claim — this is a governance violation, not a compiler error.

---

## Governance

- Changes to the admitted cone in a crate's README are **protected operations** governed by Qortara's existing procedure.
- Changes to the `prime/citations/1` format require a revision of this ADR.
- `NOT_EVALUATED` current-chain verdict is **not changed** by L1. L1 produces citation records, not Phase 7 packages.

---

## Related Decisions

- ADR-0002 (L2 — Cone-Carrying Binary): extends L1 by aggregating cited cones into a crate-level metadata section.
- ADR-0003 (L3 — Codegen Contractivity): independent of L1; operates on the contractivity surface.
- ADR-0004 (L4 — Unified Backend): deferred; depends on L1, L2, and L3.
