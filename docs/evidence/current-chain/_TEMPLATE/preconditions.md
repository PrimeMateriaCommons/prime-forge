# preconditions.md — PLACEHOLDER ONLY

> **NOT EVIDENCE.** No `phase7/package/1` package has been supplied and no
> current-chain run has begun. Do not treat this file as a completed
> precondition record. A canonical record is created only at
> `docs/evidence/current-chain/<package-sha256>/preconditions.md` by §3 of
> `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md`.

```text
Current-chain verdict: NOT_EVALUATED
crossing_verdict: NOT_ESTABLISHED
machine_usability: NOT_ESTABLISHED
```

## Current gate status before any run

```text
G1_governance: unmet
G2_phase6: unmet
G2_generation_level_ddc: unmet
G3_package: unmet
G4_verified: pending
G5_verified: pending
```

## Fields to fill after §3 workspace freeze

```text
G1_governance: <approval reference>
G2_phase6: <witnessed Phase 6 reference>
G2_generation_level_ddc: <reference>
G3_package: <package path and SHA-256>
G3_evidence_keys: <exactly_nine_verified after check>
G4_verified: pending
G5_verified: pending
config_source: docs/evidence/current-chain/<package-sha256>/config.json
config_sha256: <from config.sha256>
config_source_file: crates/phase7-federation/src/verdict.rs
config_source_sha256: <from config-source.sha256>
config_source_git_object: <from config-source.gitsha>
generator_seed_source: crates/phase7-federation/src/differential.rs
supported_format_extensions: <none unless recorded>
supported_pin_extensions: <none unless recorded>
```

## Optional §4.1 drift block, only if test counts differ

```text
test_count_drift:
  expected: "8 unit / 29 integration"
  observed: "<N unit> / <N integration>"
  reason: one_of(
    "new test added by commit <sha>",
    "test removed by commit <sha>",
    "toolchain change <version>",
    "unexplained"
  )
  proceeding: no
```

## Stable anchors preserved by this placeholder

- exactly nine evidence keys:
  `pin_map`, `recheck_protocol`, `witness_format`, `receipt_trust`,
  `license_boundary`, `revocation_plan`, `transparency_status`,
  `cross_pin_results`, `federation_attestation`;
- fixed selector priority:
  `unreadable > malformed > absent > failed > impassable > witnessed > claimed`;
- frozen generator seed:
  `0x5eed_1234_5678_9abc_u64.wrapping_add(index)` with the fixed LCG in
  `differential.rs::generate_cases()`;
- frozen holo address:
  `blake3:f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41`,
  375946 bytes;
- `Witnessed` is never collapsed into a crossing;
- all canonical evidence remains under
  `docs/evidence/current-chain/<package-sha256>/`.

This placeholder does not authorize execution, satisfy a gate, or establish a
crossing.
