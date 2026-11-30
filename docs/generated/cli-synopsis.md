# Generated CLI synopsis

Generated from clap source declarations in the two harness crates.
The synopsis is deterministic; full `cargo run -- --help` output is a command check, not a generated copy.

| Crate | Binary | Purpose |
|---|---|---|
| `phase6-audit` | `phase6-differential` | Emit only the first case whose verdict code is this number. Emit JSON lines instead of tab-separated lines. Emit a `prism/history/1` recording for `prism-code replay`. |
| `phase6-audit` | `phase6-driver` | JSON observations produced by an external regeneration run Identity of the pipeline that produced the observations Host class under which the observations were made Mark the producer independent of the chain (a DDC or witness pipeline) Second-party signature digest; required when --independent is set Output package path; defaults to stdout |
| `phase6-audit` | `phase6-verify` | Sealed Phase 6 package (JSON) Additional accepted package format; repeatable. Defaults to phase6/package/1. Git SHA of a pin this verifier understands; repeatable. Empty accepts any well-formed git SHA. |
| `phase7-federation` | `phase7-differential` | Emit only the first case whose verdict code is this number. Emit JSON lines instead of tab-separated lines. Emit a `prism/history/1` recording for `prism-code replay`. |
| `phase7-federation` | `phase7-driver` | Path to a federation observation JSON file. Producer identity recorded in evidence provenance. Host class recorded in evidence provenance. Mark the producer independent (requires a signature). Detached signature digest for an independent producer. Optional output path; stdout is used when absent. |
| `phase7-federation` | `phase7-package-check` | Path to a candidate phase7/package/1 JSON file. |
| `phase7-federation` | `phase7-sign` | Path to the target Phase 7 package JSON file Path to a file containing 32-byte Ed25519 secret seed key in lowercase hex Generate an ephemeral keypair and write the public key and secret seed to disk Governance Owner Name Governance Authority Review Procedure Output path for the generated G1 approval JSON record Output path for the public key hex file |
| `phase7-federation` | `phase7-verify` | Path to a content-addressed Phase 7 package JSON file. Detached G1 approval record covering the exact package file bytes. Trusted Ed25519 governance public key as lowercase hex, in a file. Additional accepted package format; repeatable. Additional accepted 40-character git SHA pin; repeatable. |
