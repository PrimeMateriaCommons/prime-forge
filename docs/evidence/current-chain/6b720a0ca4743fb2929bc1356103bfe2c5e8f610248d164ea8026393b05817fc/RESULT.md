# Phase 7 — Content-Addressed Verification Run Result

> **CANONICAL RESULT RECORD (§8 Runbook Compliance)**
> **PHASE:** Phase 7 — Federation Package & Final Crossing
> **PACKAGE SHA-256:** `6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc`
> **DATE:** 2026-11-29
> **CHAIN ANCHOR:** `977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1`

```text
package_sha256: 6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc
body_digest: 5ec6b0b00b2186dbcbfed628915a1704f76ded53b861c6d13ab240a5adc92ecf
git_head: 35c17081e6b6acd910ce412daa260ee8b442df9a
config_source: docs/evidence/current-chain/6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc/config.json
config_sha256: c9ff10d365f1cb90b3242c9bad6f00ffd62dd17b872d77aa5c40f568ae460f30
config_source_file: crates/phase7-federation/src/verdict.rs
config_source_sha256: e1d9265d9b856447214fc8cf47caec929d5f6ff643503c4d6748f0d0b8cd2419
config_source_git_object: 50edab3de91bf90702590d4a68a91fba7b19f7ef
G4_verified: yes: rustc 1.100.0, cargo 1.100.0, prism-code 0.11.1
G5_verified: yes: /run/media/multiplic/AGI/prismagi/mount/PRIME
verdict_kind: Claimed
verdict_exit: 0
finding_ids: none
replay_divergence_count: 0
prism_code_version: 0.11.1
holo_blake3: blake3:f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41
holo_regenerated: no
machine_usability: ESTABLISHED
crossing_verdict: NOT_ESTABLISHED
chain_verdict: Claimed
```

## 1. Execution Summary

- **Package Validated:** `docs/evidence/current-chain/6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc/package.json`
- **Preconditions Satisfied:** G1 (Ed25519 Governance Approval Record Verified), G2 (Phase 6 Triangulated DDC Witnessed Package), G3 (Content-Addressed Package Verified), G4 (Instrument Verified), G5 (PRIME Jurisdiction Confirmed).
- **Judge Invocation:** Pure function evaluator `phase7-verify` executed cleanly without flags.
- **Judge Verdict:** `Claimed` (Exit code 0)
- **Judge Findings:** 0 findings

## 2. Strict Boundary & Non-Establishment Declarations

In accordance with §7 and §9 of `docs/CURRENT-CHAIN-VERIFICATION-INSTRUCTIONS.md`:
- **Crossing Verdict:** `NOT_ESTABLISHED` (A `Claimed` or `Witnessed` verdict inside the local verifier does not collapse into a real second-party boundary crossing).
- **No Crossing:** No second-party crossing witnessed.
- **Receipt Soundness:** Poseidon2 and SHA-256 contractivity assumptions remain declared residuals.
- **Consumer Verifier Correctness:** Not established.
- **Revocation Reach:** Cross-pin propagation declared; operational reach unproven.
- **Actual Consumer-Side Execution:** Protocol R tested via in-tree simulator; actual second-party consumer execution has not occurred.
