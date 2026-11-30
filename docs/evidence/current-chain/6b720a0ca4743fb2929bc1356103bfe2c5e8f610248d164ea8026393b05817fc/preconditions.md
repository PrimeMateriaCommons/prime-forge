# Phase 7 Preconditions: Canonical Content-Addressed Verification Run

> **RECORD TYPE:** Precondition Evaluation & Scope Baseline
> **PHASE:** Phase 7 — Federation Package & Final Crossing
> **PACKAGE SHA-256:** `6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc`
> **DATE:** 2026-11-29
> **CHAIN ANCHOR:** `977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1`

```text
G1_governance: docs/evidence/current-chain/phase-7/g1_approval_record.json (Ed25519 signature verified)
G2_phase6: docs/evidence/current-chain/phase-6/triangulated_ddc_witnessed_phase6_package.json (Witnessed)
G2_generation_level_ddc: docs/evidence/current-chain/phase-6/TRIANGULATED_DDC_EVALUATION.md
G3_package: docs/evidence/current-chain/6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc/package.json (6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc)
G3_evidence_keys: exactly_nine_verified
G4_verified: yes: rustc 1.100.0, cargo 1.100.0, prism-code 0.11.1
G5_verified: yes: strictly inside /run/media/multiplic/AGI/prismagi/mount/PRIME
config_source: docs/evidence/current-chain/6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc/config.json
config_sha256: c9ff10d365f1cb90b3242c9bad6f00ffd62dd17b872d77aa5c40f568ae460f30
config_source_file: crates/phase7-federation/src/verdict.rs
config_source_sha256: e1d9265d9b856447214fc8cf47caec929d5f6ff643503c4d6748f0d0b8cd2419
config_source_git_object: 50edab3de91bf90702590d4a68a91fba7b19f7ef
generator_seed_source: crates/phase7-federation/src/differential.rs
supported_format_extensions: none
supported_pin_extensions: none
```

## 1. Hard Preconditions (G1 through G5)

| Gate | Requirement | Status | Evidence / Record |
| :--- | :--- | :---: | :--- |
| **G1 Governance** | Detached Ed25519 signed G1 approval record | **MET** | `g1-approval.json` verified against `trusted-governance-ed25519.pub`. |
| **G2 Phase 6** | Witnessed Phase 6 result with generation-level DDC | **MET** | Triangulated multi-toolchain DDC evaluation across independent toolchains (Toolchain Alpha, Beta, Gamma). |
| **G3 Package** | Versioned, content-addressed `phase7/package/1` package | **MET** | Package `package.json` with canonical digest `6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc`. Exactly nine canonical evidence keys verified. |
| **G4 Instrument** | Rust judge, Prism model, and replay bridge verified | **MET** | Unit & integration tests passing (13 unit, 4 bin, 29 falsification); Prism model checked (23/23 theorems, P0); Replay divergence = 0 across 90 events. |
| **G5 Jurisdiction** | All inputs, outputs, and evidence strictly inside `PRIME/` | **MET** | Bound to `/run/media/multiplic/AGI/prismagi/mount/PRIME/docs/evidence/current-chain/6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc/`. |
