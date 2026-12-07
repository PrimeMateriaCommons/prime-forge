# TS-05 Out-of-Scope Waiver

**Date:** 2026-12-02
**Owner:** lockfile / prismpm owner
**Status:** WAIVED — time-boxed, not permanent
**Blocks verdict?** No — see `JUDGE-KEY-MAP.md` Part 2.
**Recheck date:** 2027-03-02 (90 days)
**Recheck owner:** lockfile / prismpm owner
**Recheck test:** a prismpm release built against lexlean ≥0.4.4 exists in the
mount and `prismpm check && prismpm build` exits 0 in `compliance/app/`; or
`compliance/app/lexlean.toml` is reverted to `lexlean/project/1` and TS-05
passes. If neither holds on the recheck date, this waiver is renewed with a
new date and the reason recorded here — it is not silently permanent.

## The failure

`compliance/run_tests.py` TS-05 runs `prismpm check && prismpm build` in
`compliance/app/`. It fails with:

```
LLC0103: unsupported project schema `lexlean/project/2`
```

## Root cause (verified, not inferred)

| Component | Version | Project schema |
|-----------|---------|----------------|
| `compliance/app/lexlean.toml` | — | `lexlean/project/2` |
| `compliance/app/lexlean.lock` | `lexlean/lock/4` | pins lexlean 0.4.3 |
| installed `prismpm` | 0.5.0 | statically links lexlean 0.4.3 → project/1 only |
| `PIRTM/lexlean` (source) | 0.4.4 | supports project/2 |
| `PIRTM/prismpm/prismpm-main` | 0.5.0 | vendors lexlean 0.4.3 → project/1 only |

A mount-wide search for a project/2-capable prismpm found none:

```
grep -rln "lexlean/project/2" --include="*.rs" --include="*.toml" <mount>
  → only PIRTM/lexlean (the compiler), never a prismpm
```

The app config is ahead of the pinned toolchain. This is a **toolchain
version skew**, not a code defect in this repository.

## Why it is waived rather than fixed here

1. Fixing it requires a prismpm release built against lexlean ≥0.4.4. No such
   artifact exists in the mount, and building one is outside this repository's
   scope.
2. The file `compliance/app/lexlean.toml` is unmodified by this work
   (`git diff HEAD -- compliance/` is empty); the skew predates it.
3. TS-05 is a build gate (HG-10), not one of the nine judge keys. The Phase 7
   verdict is a pure function of the package body, body digest, nine evidence
   keys, and the G1 signature (`JUDGE-KEY-MAP.md`).

## Exit condition and recheck

This waiver is lifted when either:

- a prismpm release built against lexlean ≥0.4.4 is pinned in
  `compliance/app/prismpm.lock` and `lexlean.lock`, and TS-05 passes; or
- `compliance/app/lexlean.toml` is reverted to `lexlean/project/1` to match the
  pinned toolchain, and TS-05 passes.

**Recheck date 2027-03-02, owner: lockfile / prismpm owner.** On that date the
owner re-runs the recheck test above. If neither exit holds, the waiver is
renewed with a new date and the reason appended here. The absence of a
project/2 prismpm is therefore treated as time-boxed, never permanent.