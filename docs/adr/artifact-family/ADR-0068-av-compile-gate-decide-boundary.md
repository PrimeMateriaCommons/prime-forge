# ADR-0068: av-compile → gate-decide boundary (CLI, not library)

**Status:** Proposed  
**Date:** 2026-12-05  
**Project:** PRIME / prime-forge (`crates/av-compile/`)  
**Supersedes:** none  
**Related:** ADR-0066 (av-compile/av-gen pipeline), ADR-0058 S3 (rustc_codegen_pirtm separate workspace)

## 1. Problem

`av-compile` lowers a `prism/av/1` envelope into LexLean 1.2 + Rust. Per AGENTS.md R6, it cannot depend on `gate-decide` as a path dependency: `gate-decide` is its own workspace root (`crates/gate-decide/Cargo.toml` has `[workspace]`). `av-compile` needs `gate-decide`'s ACCEPT/HALT floor *before* lowering. Separately, `rustc_codegen_pirtm` is its own nightly dylib workspace (pinned nightly-2026-09-17, excludes from crates workspace) and cannot be a workspace dependency either.

## 2. Decision

`av-compile` interacts with both external components strictly via CLI/process boundary:

1. **gate-decide**: `av-compile` invokes the `gate-decide` binary (resolved from `crates/gate-decide/target/debug/gate-decide` at build time, or from `PATH`), passing the content hash via `AV_CONTENT_HASH` env. `gate-decide` returns `ACCEPT: cli-valid` (exit 0) or `HALT` (non-zero). av-compile treats `ACCEPT` as the gate floor before proceeding to lower; `HALT` aborts with a typed refusal.

2. **rustc_codegen_pirtm**: `av-compile` embeds the codegen invocation as a string (command + args) in the generated `src/lib.rs`; it does not link or path-depend on the dylib. The invocation is executed at build time by the consumer, not by av-compile.

Both cross a process boundary; neither is a library dependency of `av-compile`.

## 3. Consequences

### Positive
- Respects AGENTS.md R6 (no path/wildcard/Git/dev substitutes) and ADR-0058 S3 (separate workspace not absorbed).
- `gate-decide` and `rustc_codegen_pirtm` remain independently versioned/pinned; `av-compile` is decoupled from their internal APIs.
- Honest process boundary: gate decision is an observable subprocess result, not an in-process assumption.

### Negative
- `av-compile` cannot call `gate-decide::decide()` in-process; it must shell out and parse CLI output/env.
- `gate-decide` binary must be built separately (CI does this in the `av` job before `av-compile` tests).
- Codegen errors surface at the consumer's build time, not at av-compile time.

## 4. Does Not Establish
- That `gate-decide` binary is on `PATH` at runtime (consumer responsibility; CI builds it).
- That `rustc_codegen_pirtm` dylib loads at the consumer's toolchain (separate nightly workspace).
- That gate-decide's ACCEPT implies semantic validity of the lowered LexLean/Rust (gate is a floor, not a guarantee).

## 5. References
- ADR-0058 S3 — rustc_codegen_pirtm is its own workspace, must not be absorbed into prime-forge workspace
- ADR-0066 — av-compile and av-gen pipeline
- crates/gate-decide — `decide(&ProgramCandidate) -> GateDecision`

## Changelog
| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-05 | Initial decision: av-compile shells out to gate-decide binary and rustc_codegen_pirtm via CLI string |
