# ADR-0061: Workspace manifest path fix — mirror of ADR-0028 (prismagi, disk-only)

**Status:** Accepted (recorded in prime-forge for audit trail)  
**Date:** 2026-12-05  
**Project:** PRIME / prime-forge  
**Supersedes:** none  
**Related:** ADR-0060 (wire `verify` into pirtm `lib.rs`)

## Context

The root workspace manifest at `/run/media/multiplic/AGI/prismagi/Cargo.toml` listed a member path that does not exist:

```toml
members = [
    "crates/prismagi-core",
    "crates/prismagi-cli",
    "crates/prismagi-pty",
    "crates/prismagi-tools",
    "mount/REPOS/rh-zero-multi-brane/foundry_surface_rh_zmb",
]
```

`mount/REPOS/rh-zero-multi-brane/foundry_surface_rh_zmb` is absent — `mount/REPOS/` itself does not exist on this filesystem. Cargo fails to load the manifest (`failed to read ... No such file or directory`), so `cargo check`, `cargo test`, and the pre-commit hook all exit non-zero before evaluating any crate.

The `foundry_surface_rh_zmb` crate actually exists at:

```
/run/media/multiplic/AGI/prismagi/mount/MATHEMATICS/rh-zero-multi-brane/foundry_surface_rh_zmb/
```

It contains `Cargo.toml` (package name `foundry_surface_rh_zmb`) and `library/`.

## Decision

Remove the broken `mount/REPOS/rh-zero-multi-brane/foundry_surface_rh_zmb` entry from the root workspace `members` list.

**Rationale:** The crate lives under `mount/MATHEMATICS/rh-zero-multi-brane/`, a separate subsystem tree (`rh-zero-multi-brane`), not under the PrismAGI workspace. Including it in the PrismAGI workspace is a path error; keeping a dangling member breaks the entire workspace manifest. If the crate is later intended as a PrismAGI workspace member, the path should be corrected to its real location and the crate vetted for workspace compatibility.

## Consequences

### Positive
- `cargo check` and `cargo test` at the root workspace load the manifest successfully.
- Pre-commit hook no longer fails on manifest load before any crate is checked.

### Negative
- `foundry_surface_rh_zmb` is no longer part of the PrismAGI workspace; its crates are not built by `cargo build --workspace`. (It was not buildable before either, due to the missing path.)

## Audit-trail note

The primary ADR record for this decision is `ADR-0028` at `/run/media/multiplic/AGI/prismagi/docs/adr/0028-fix-workspace-manifest-member-path.md`. However, `prismagi/` is gitignored at the parent AGI repo level (`/run/media/multiplic/AGI/.git/info/exclude` line 32), so ADR-0028 and the `Cargo.toml` fix are **disk-only, not in git history**. This ADR-0061 entry exists so the decision is documented in a tracked repo (prime-forge). To make it reproducible from a clone, either remove/adjust the exclude rule and commit ADR-0028 + the manifest fix, or keep ADR-0061 as the canonical record here.

The HG-10 compliance fix (lexlean `spec`/`language` and lockfile in `compliance/app/`) shares the same limitation: `compliance/` is an unpopulated gitlink (tracked at commit `8122d66f`) inside prime-forge, so that fix is also disk-only until the submodule is initialized and committed separately.
## Alternatives

1. **Correct the path** to `mount/MATHEMATICS/rh-zero-multi-brane/foundry_surface_rh_zmb` — rejected pending verification that the crate is workspace-compatible (edition, dependency alignment). Can be revisited as a follow-up.
2. **Remove the entry** (adopted) — immediate, low-risk fix; restores workspace integrity.

## References

- ADR-0028 — primary record (prismagi, disk-only)
- ADR-0060 — wire `verify` into pirtm `lib.rs` (this repo, committed `c2ffc108`)
- `/run/media/multiplic/AGI/prismagi/Cargo.toml` — root workspace manifest (line 8, fixed on disk)
- `mount/MATHEMATICS/rh-zero-multi-brane/foundry_surface_rh_zmb/Cargo.toml` — actual crate location

## Changelog

| Version | Date | Changes |
|---|---|---|
| 1.0.0 | 2026-12-05 | Initial decision: remove broken `foundry_surface_rh_zmb` member path; recorded in prime-forge for audit trail |
