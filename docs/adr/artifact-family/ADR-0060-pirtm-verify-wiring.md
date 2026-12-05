# ADR-0060: Wire `verify` module into pirtm `lib.rs`

**Status:** Proposed  
**Date:** 2026-12-05  
**Project:** PRIME / prime-forge (`crates/pirtm/`)  
**Supersedes:** none  
**Related:** ADR-0037 (`.av` verifier path), ADR-0059 (`.av` source field generalization)

## Context

`crates/pirtm/src/verify.rs` exists with `pub enum VerifyVerdict`, `pub fn verify_av`, and `pub enum VerifyError`, but `crates/pirtm/src/lib.rs` declares no `pub mod verify;`:

```rust
pub mod ast;
pub mod crmf;
pub mod envelope;
pub mod latex;
pub mod registry;
pub mod tensor;
```

Consequently `crates/pirtm/tests/verify_av.rs` fails with `E0432: unresolved import pirtm::verify` because it does:

```rust
use pirtm::verify::{verify_av, VerifyVerdict};
```

This is a pre-existing breakage unrelated to ADR-0059's `source_pirtm` → `source` rename (which only touched test JSON field names and a doc comment in `verify.rs`).

## Decision

Add `pub mod verify;` to `crates/pirtm/src/lib.rs` alongside the other module declarations, and re-export `VerifyVerdict` and `verify_av`:

```rust
pub mod verify;

pub use verify::{VerifyVerdict, verify_av};
```

**Rationale:** The `verify` module already exists and is fully implemented; it simply isn't exposed. The `verify_av.rs` integration test is the canonical exercise of `.av` verification (ADR-0037) and should compile and run. Wiring it into `lib.rs` restores that test path.

## Consequences

### Positive
- `cargo test --test verify_av` compiles and passes.
- `pirtm::verify::{verify_av, VerifyVerdict}` is publicly accessible.
- ADR-0059's rename (`source_pirtm` → `source` in `verify_av.rs` test JSON) is actually exercised.

### Negative
- None identified; the module already exists and compiles.

## Alternatives

1. **Wire into `lib.rs` (adopted)** — minimal, standard Rust module exposure; matches existing pattern for `ast`, `envelope`, `registry`, `tensor`.
2. **Change `verify_av.rs` to use a relative path** (`use crate::verify::...`) — not applicable; integration tests are compiled as separate crates and cannot use `crate::`.
3. **Delete `verify_av.rs`** — rejected; it is the only test exercising `.av` verification logic.

## References

- ADR-0037 — `.av` verifier path (defines `verify_av` semantics)
- ADR-0059 — `.av` source field generalization (renamed test JSON field `source_pirtm` → `source`)
- `crates/pirtm/src/lib.rs` — missing `pub mod verify;`
- `crates/pirtm/src/verify.rs` — existing module with `verify_av`, `VerifyVerdict`, `VerifyError`
- `crates/pirtm/tests/verify_av.rs` — test importing `pirtm::verify`

## Changelog

| Version | Date | Changes |
|---|---|---|
| 1.0.0 | 2026-12-05 | Initial decision: add `pub mod verify;` to pirtm `lib.rs` |
