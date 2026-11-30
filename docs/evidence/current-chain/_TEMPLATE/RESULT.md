# RESULT.md — PLACEHOLDER ONLY

> **NOT A COMPLETION RECORD.** No package was supplied, `evaluate()` has not
> been invoked, and no `RESULT.md` has been written for the current chain. Do
> not copy this placeholder into a canonical evidence directory as a result.
> Canonical `RESULT.md` is written only at
> `docs/evidence/current-chain/<package-sha256>/RESULT.md` after §5 and §8 of
> `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md`.

Current reporting header, which this placeholder does **not** supersede:

```text
Current-chain verdict: NOT_EVALUATED
crossing_verdict: NOT_ESTABLISHED
machine_usability: NOT_ESTABLISHED
G1 (governance): unmet
G2 (Phase 6 + gen-level DDC): unmet
G3 (versioned package): unmet
G4 / G5: pending per-run establishment
```

## Completion fields to fill only after a real invocation

```text
package_sha256: <PKG_SHA>
body_digest: <from package.json>
git_head: <from git-head.txt>
config_source: docs/evidence/current-chain/<PKG_SHA>/config.json
config_sha256: <from config.sha256>
config_source_file: crates/phase7-federation/src/verdict.rs
config_source_sha256: <from config-source.sha256>
config_source_git_object: <from config-source.gitsha>
G4_verified: <yes: rustc/cargo and prism-code versions>
G5_verified: <yes: PRIME_ROOT path confirmation>
verdict_kind: <VerdictKind, never NOT_EVALUATED after a real invocation>
verdict_exit: <0, 1, or 2>
finding_ids: <comma-separated, or none>
replay_divergence_count: <0 required if invoked>
prism_code_version: <from prism-code-version.txt>
holo_blake3: <recorded address>
holo_regenerated: <yes/no, with reason>
machine_usability: <ESTABLISHED only if G1 is recorded; otherwise NOT_ESTABLISHED>
crossing_verdict: NOT_ESTABLISHED
chain_verdict: <VerdictKind, never NOT_EVALUATED after a real invocation>
```

## Stable anchors preserved by this placeholder

- exactly nine evidence keys, no more and no fewer;
- fixed selector priority:
  `unreadable > malformed > absent > failed > impassable > witnessed > claimed`;
- frozen differential seed:
  `0x5eed_1234_5678_9abc_u64.wrapping_add(index)` with the fixed LCG in
  `differential.rs::generate_cases()`;
- frozen holo address:
  `blake3:f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41`,
  375946 bytes;
- `Witnessed` is necessary but not sufficient for a crossing;
- all canonical evidence remains under
  `docs/evidence/current-chain/<package-sha256>/`.

Explicit non-establishments:

```text
No crossing. No witnessed Phase 6. No governance authorization.
No license legality claim. No receipt soundness claim.
No consumer verifier correctness claim. No revocation reach.
No generation-level DDC.
```

This placeholder is instruction scaffolding only. It does not establish a
verdict, satisfy G1–G5, or authorize execution.
