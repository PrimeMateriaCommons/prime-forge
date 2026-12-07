/**
 * L3 toolchain pins (ADR-0056 condition 3, ADR-0058 S3).
 *
 * Records the exact nightly that carries `rustc-dev` for L3, so an upgrade is
 * deliberate rather than incidental. Stable builds are unaffected: ADR-0003
 * isolates the nightly requirement to the codegen backend.
 */

export interface ToolchainPin {
  readonly channel: string;
  readonly components: readonly string[];
  readonly profile: string;
  readonly host: string;
  readonly reason: string;
}

export interface ToolchainRegistry {
  readonly version: string;
  readonly l3_codegen: ToolchainPin;
  readonly stable: ToolchainPin;
  readonly upgradeProcedure: readonly string[];
}

export const TOOLCHAINS: ToolchainRegistry = {
  version: "1",

  l3_codegen: {
    channel: "nightly-2026-09-17",
    components: ["rust-src", "rustc-dev", "llvm-tools", "rustfmt"],
    profile: "minimal",
    host: "x86_64-unknown-linux-gnu",
    reason:
      "Only installed nightly in the fleet that carries rustc-dev; " +
      "rustc_codegen_pirtm requires it for MIR access via rustc_driver.",
  },

  stable: {
    channel: "1.97.1",
    components: ["rustfmt", "clippy"],
    profile: "minimal",
    host: "x86_64-unknown-linux-gnu",
    reason:
      "Default build and CI channel; unaffected by the L3 nightly pin " +
      "(ADR-0003 nightly isolation).",
  },

  upgradeProcedure: [
    "Install the candidate nightly with rustc-dev: rustup toolchain install <nightly> --component rustc-dev",
    "Update l3_codegen.channel here and in crates/rustc_codegen_pirtm/rust-toolchain.toml",
    "Rebuild rustc_codegen_pirtm and run the Phase 3a differential suite",
    "Record the new pin in the PR description; an upgrade that changes a gate verdict is a finding",
  ],
} as const;

/** The nightly channel L3 codegen must be built with. */
export const L3_CODEGEN_CHANNEL: string = TOOLCHAINS.l3_codegen.channel;