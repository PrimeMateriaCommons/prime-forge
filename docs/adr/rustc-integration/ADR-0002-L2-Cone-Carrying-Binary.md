# ADR-0002 — L2: Rustc Integration — Cone-Carrying Binary

| Field        | Value                                           |
|--------------|-------------------------------------------------|
| **ID**       | ADR-0002                                        |
| **Layer**    | L2 — Cone-Carrying Binary                       |
| **Status**   | Accepted                                        |
| **Date**     | 2026-11-29                                      |
| **Authors**  | PRIME Engineering                               |
| **Deciders** | Architecture Review / Qortara Governance        |
| **Depends on** | ADR-0001 (L1 — Citation Surface)              |

---

## Context and Problem Statement

ADR-0001 (L1) establishes that individual Rust symbols may cite Lean theorems via `#[lean_certified]`, embedding a `.prism-citations` section in the binary. However, L1 operates at the *symbol level*: it records that `fn dispatch` cites theorem `TextRequest.dispatch` with cone `{propext, Quot.sound, Classical.choice}`. It does not answer the crate-level question:

> **What is the aggregate formal cone of this Rust crate?**

A crate may contain hundreds of `#[lean_certified]` symbols, each citing different theorems with different cones. Consumers of the crate need a single, verifiable answer: "the union of all cones admitted by this crate is exactly this set, and that set is a subset of the admitted cone declared by the crate's trust record." Without a crate-level cone, the verifier must parse every binary at consumption time — this does not scale and makes automated supply-chain audits impractical.

---

## Decision Drivers

- **Supply-chain auditability** — A downstream consumer must be able to audit a crate's entire cone without parsing all its symbols.
- **Monotonicity** — Adding a new `#[lean_certified]` citation must only *expand* the declared cone, never silently contract it.
- **Compiler independence** — Like L1, L2 must require no rustc internals or nightly features.
- **Governance traceability** — Changes to the crate's declared admitted cone are protected operations; the binary must make cone changes detectable by diff.
- **Composability** — When crate A depends on crate B, A's cone includes B's cone; the section format must support transitive composition.

---

## Considered Options

1. **Crate-level `Cargo.toml` metadata field** — build-time only; not in binary; not composable at link time.
2. **Separate `.prism-cone` ELF/Mach-O section in the binary** — crate-level cone embedded alongside `.prism-citations`; composable at link time via linker script or xtask post-processing.
3. **Extend `.prism-citations` with a crate-level summary block** — single section; avoids adding a new section name; slightly harder to parse independently.
4. **External cone manifest (JSON file shipped alongside crate)** — not in binary; loses the "verifiable from artifact alone" property.

---

## Decision Outcome

**Chosen: Option 2 — a separate `.prism-cone` ELF/Mach-O section containing the crate's aggregate cone, produced by a Cargo xtask `prime-cone-seal` run after compilation.**

The xtask:
1. Parses all `.prism-citations` sections in the compiled crate and its dependencies.
2. Computes the union of all cited cones.
3. Verifies that the union is a subset of the crate's declared *admitted cone* (defined in `prime-cone.toml` at the crate root).
4. Writes the result to the `.prism-cone` section.

The verifier (`prime-cite-verify`) is extended to validate the `.prism-cone` section independently of the symbol-level citations.

### Rationale

A separate section keeps the crate-level and symbol-level claims independently verifiable. Downstream tooling (e.g., a CI check on a dependent crate) can read `.prism-cone` without parsing `.prism-citations`. Option 3 would merge the two concerns, making the section harder to query and harder to extend. Options 1 and 4 lose binary-embeddability.

### Consequences

**Positive:**
- Downstream consumers audit one section, not hundreds of symbols.
- Transitive cone composition is explicit: `prime-cone-seal` processes dependency cones before writing the final section.
- Cone changes are detectable by binary diff of the `.prism-cone` section — a CI step can flag unexpected cone expansions as governance events.
- `admitted_cone` in `prime-cone.toml` is the single, human-reviewable source of truth for what axioms a crate is permitted to admit.

**Negative / Risks:**
- `prime-cone-seal` must be run after every build that changes citations; it is not automatically invoked by `cargo build`.
- If a crate's `.prism-cone` section is out of date (stale seal), the verifier must detect and reject it — this requires a build-timestamp or content-hash in the section.
- Transitive dependency chain must be fully sealed; a dependency without a `.prism-cone` section is treated as cone-unknown, which propagates to any dependent.

---

## Implementation Specification

### `prime-cone.toml` (crate root)

```toml
[cone]
admitted = ["propext", "Quot.sound", "Classical.choice"]
# "admitted" is the ceiling. The sealer verifies that the actual union
# of all cited cones is a subset of this list.
```

### `.prism-cone` section format

```json
{
  "format": "prism/cone/1",
  "crate": "prime-dispatch",
  "version": "0.3.1",
  "seal_timestamp": "2026-11-29T20:00:00Z",
  "content_hash": "blake3:a1b2c3…",
  "admitted_cone": ["propext", "Quot.sound", "Classical.choice"],
  "actual_cone": ["propext", "Quot.sound", "Classical.choice"],
  "cone_status": "within_admitted",
  "dependency_cones": {
    "prime-kernel 0.9.0": ["propext"],
    "prime-pirtm 0.2.0": ["Quot.sound", "Classical.choice"]
  },
  "provisional_citations": 3
}
```

### `prime-cone-seal` xtask workflow

```
cargo build --release
  └─▶ .prism-citations sections emitted by #[lean_certified] macro
cargo xtask cone-seal
  ├─▶ parse all .prism-citations in crate + deps
  ├─▶ compute union of cited cones
  ├─▶ verify union ⊆ admitted_cone (from prime-cone.toml)
  ├─▶ if overflow → ERROR: cone exceeds admitted; governance review required
  └─▶ write .prism-cone section to binary
```

### Verifier extensions

| Check | Verdict |
|-------|---------|
| `.prism-cone` present and content_hash matches | `CONE_SEALED` |
| actual_cone ⊆ admitted_cone | `CONE_WITHIN_ADMITTED` |
| actual_cone ⊄ admitted_cone | `CONE_OVERFLOW` |
| Section absent or hash mismatch | `CONE_NOT_SEALED` |
| Dependency has no `.prism-cone` | `CONE_UNKNOWN_DEPENDENCY` |

### Deliverables

| Artifact | Description |
|----------|-------------|
| `crates/prime-cone-seal/` | xtask crate: parses citations, writes `.prism-cone` |
| `prime-cone.toml` (per crate) | Machine-readable admitted-cone declaration |
| Extended `prime-cite-verify` | Validates `.prism-cone` section |
| CI step: `cone-check` | Fails PR if `actual_cone ⊄ admitted_cone` or section is stale |

---

## Preconditions

| Precondition | Status | Consequence if unmet |
|---|---|---|
| L1 (ADR-0001) implemented | Required | No `.prism-citations` to aggregate |
| `prime-cone-seal` xtask | **Not yet built** | L2 not usable until delivered |
| Dependency cones sealed | Partial (progressive rollout) | Deps without cone treated as `CONE_UNKNOWN_DEPENDENCY` |

---

## Trust Boundary Declaration

> **L2 is an aggregation layer.** The `.prism-cone` section summarises L1 citations; it does not add new formal claims beyond L1. If L1 citations are `provisional`, the cone section carries that provisionality forward. The admitted cone in `prime-cone.toml` is a governance record — it declares intent, not proof. Proof remains in the cited Lean attestations.

> **The sealer is a PRIME-side tool, not an auditor.** `prime-cone-seal` does arithmetic (set union, subset check); it does not prove anything. Its correctness is established by differential test, not by a Lean proof. This is a declared residual.

---

## Governance

- Changes to `prime-cone.toml` (expanding the admitted cone) are **protected operations** under Qortara.
- CI `cone-check` failure must block merge.
- `NOT_EVALUATED` current-chain verdict is **not changed** by L2.

---

## Related Decisions

- ADR-0001 (L1): symbol-level citations that L2 aggregates.
- ADR-0003 (L3): independent contractivity surface; does not share the cone concept.
- ADR-0004 (L4): unified backend that combines L1 + L2 + L3 at codegen. Deferred.
