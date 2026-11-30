//! Phase 4: Bridges Demotion to Adapters with Host-Assumption & Bot-Budget Accounting.
//!
//! Complies with ADR-0044.
//! External runtimes (Node.js, CLR/.NET, Ruby, C/C++, Go, Python) reside strictly outside the TCB.
//! Shipped bridges are formally demoted to untrusted adapters outside the proof boundary.
//! Every adapter must declare a machine-readable `AdapterManifest` and adhere to monotonic `bot`-budget constraints.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use crate::budget::{BotBudgetPolicy, BotBudgetTracker, BudgetError};

/// Classification of adapter verification tiers as mandated by ADR-0044.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AdapterTier {
    /// Reserved exclusively for the reference core (`core-wasm@1`) possessing machine-checked refinement semantics.
    Verified,
    /// Adapters accompanied by automated differential replay suites and conformance proofs under declared host assumptions.
    Validated,
    /// Foreign bindings (e.g. Node, Ruby, .NET, C) that marshal data into PRIME IR without verified host guarantees.
    AdapterOnly,
}

impl AdapterTier {
    /// Returns canonical tier identifier string.
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Verified => "verified",
            Self::Validated => "validated",
            Self::AdapterOnly => "adapter-only",
        }
    }
}

/// Abstract machine target and execution environment ABI.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct HostEnvironmentAbi {
    /// Identifier of the target platform/runtime (e.g., "node@20", "dotnet@8", "ruby@3.2", "native@glibc").
    pub target_runtime: String,
    /// Execution architecture (e.g., "wasm32-unknown-unknown", "x86_64-unknown-linux-gnu").
    pub architecture: String,
    /// Permitted system calls / host imports.
    pub permitted_syscalls: Vec<String>,
    /// Enumeration of known unverified edge behaviors (e.g., "ieee754_floating_point_drift", "gc_pause_jitter").
    pub unverified_edge_behaviors: Vec<String>,
}

/// Machine-readable host-assumption manifest for an adapter.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AdapterManifest {
    /// Adapter identifier name (e.g., "prism_node", "prism_dot_net", "prism_c").
    pub adapter_id: String,
    /// Source language / runtime environment.
    pub language: String,
    /// Declared verification tier.
    pub tier: AdapterTier,
    /// Host ABI and execution environment assumptions.
    pub abi: HostEnvironmentAbi,
    /// Monotonic resource budget policy allocated to this adapter.
    pub budget_policy: BotBudgetPolicy,
}

impl AdapterManifest {
    /// Computes the cryptographic checksum (SHA-256) of the host-assumption manifest.
    pub fn compute_manifest_digest(&self) -> Result<String, serde_json::Error> {
        let bytes = serde_json::to_vec(self)?;
        let mut hasher = Sha256::new();
        hasher.update(&bytes);
        Ok(format!("{:x}", hasher.finalize()))
    }

    /// Verifies whether the adapter is legally allowed to make claims of verification.
    /// Invariant: No adapter outside `core-wasm@1` may claim `AdapterTier::Verified`.
    pub fn validate_claims(&self) -> Result<(), &'static str> {
        if self.tier == AdapterTier::Verified && self.adapter_id != "prism_core_wasm" {
            return Err("Violation of ADR-0044: Only reference core-wasm may claim Verified tier");
        }
        if self.abi.target_runtime.is_empty() {
            return Err("target_runtime must not be empty");
        }
        Ok(())
    }
}

/// Per-Language Verification Matrix entry.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AdapterMatrixEntry {
    pub adapter_id: String,
    pub language: String,
    pub tier: AdapterTier,
    pub manifest_digest: String,
    pub tcb_status: String,
    pub conformance_verdict: String,
}

/// Canonical registry of demoted adapters with bot-budget enforcement.
pub struct AdapterRegistry;

impl AdapterRegistry {
    /// Generates canonical default manifest for common adapters.
    pub fn get_manifest(adapter_id: &str) -> Option<AdapterManifest> {
        match adapter_id {
            "prism_node" => Some(AdapterManifest {
                adapter_id: "prism_node".to_string(),
                language: "javascript/typescript (v8)".to_string(),
                tier: AdapterTier::AdapterOnly,
                abi: HostEnvironmentAbi {
                    target_runtime: "nodejs@20".to_string(),
                    architecture: "x86_64-linux".to_string(),
                    permitted_syscalls: vec!["process.hrtime".to_string(), "fs.read".to_string()],
                    unverified_edge_behaviors: vec![
                        "v8_jit_deopt".to_string(),
                        "ieee754_double_precision_variance".to_string(),
                    ],
                },
                budget_policy: BotBudgetPolicy {
                    max_invocations: 500,
                    max_ingress_bytes: 1024 * 1024,
                    max_egress_bytes: 1024 * 1024,
                    fuel_limit: 1_000_000,
                    permitted_symbols: vec!["node_invoke".to_string()],
                },
            }),
            "prism_dot_net" => Some(AdapterManifest {
                adapter_id: "prism_dot_net".to_string(),
                language: "c#/f# (clr)".to_string(),
                tier: AdapterTier::AdapterOnly,
                abi: HostEnvironmentAbi {
                    target_runtime: "dotnet@8.0".to_string(),
                    architecture: "x86_64-linux".to_string(),
                    permitted_syscalls: vec!["System.DateTime.UtcNow".to_string()],
                    unverified_edge_behaviors: vec![
                        "clr_tiered_compilation".to_string(),
                        "simd_hardware_drift".to_string(),
                    ],
                },
                budget_policy: BotBudgetPolicy {
                    max_invocations: 500,
                    max_ingress_bytes: 1024 * 1024,
                    max_egress_bytes: 1024 * 1024,
                    fuel_limit: 1_000_000,
                    permitted_symbols: vec!["dotnet_invoke".to_string()],
                },
            }),
            "prism_c" => Some(AdapterManifest {
                adapter_id: "prism_c".to_string(),
                language: "c11/glibc".to_string(),
                tier: AdapterTier::Validated,
                abi: HostEnvironmentAbi {
                    target_runtime: "glibc@2.38".to_string(),
                    architecture: "x86_64-linux".to_string(),
                    permitted_syscalls: vec!["clock_gettime".to_string()],
                    unverified_edge_behaviors: vec![
                        "fma_contraction_differences".to_string(),
                        "compiler_undefined_behavior".to_string(),
                    ],
                },
                budget_policy: BotBudgetPolicy {
                    max_invocations: 1_000,
                    max_ingress_bytes: 2 * 1024 * 1024,
                    max_egress_bytes: 2 * 1024 * 1024,
                    fuel_limit: 2_000_000,
                    permitted_symbols: vec!["c_entry".to_string()],
                },
            }),
            "prism_ruby_rails" => Some(AdapterManifest {
                adapter_id: "prism_ruby_rails".to_string(),
                language: "ruby (mri)".to_string(),
                tier: AdapterTier::AdapterOnly,
                abi: HostEnvironmentAbi {
                    target_runtime: "ruby@3.2".to_string(),
                    architecture: "x86_64-linux".to_string(),
                    permitted_syscalls: vec!["Process.clock_gettime".to_string()],
                    unverified_edge_behaviors: vec![
                        "mri_interpreter_rounding".to_string(),
                        "gvl_context_switch_jitter".to_string(),
                    ],
                },
                budget_policy: BotBudgetPolicy {
                    max_invocations: 200,
                    max_ingress_bytes: 512 * 1024,
                    max_egress_bytes: 512 * 1024,
                    fuel_limit: 500_000,
                    permitted_symbols: vec!["ruby_eval".to_string()],
                },
            }),
            _ => None,
        }
    }

    /// Evaluates an adapter invocation against its bot budget.
    /// Rejects unconditionally if host call limits or payload bytes are exceeded.
    pub fn execute_budgeted_host_call(
        manifest: &AdapterManifest,
        tracker: &mut BotBudgetTracker,
        symbol: &str,
        fuel_cost: u64,
        ingress_bytes: u64,
        egress_bytes: u64,
    ) -> Result<(), BudgetError> {
        tracker.charge_fuel(fuel_cost, &manifest.budget_policy)?;
        tracker.record_host_call(
            symbol,
            ingress_bytes,
            egress_bytes,
            &manifest.budget_policy,
        )
    }

    /// Builds the Per-Language Verification Matrix for audited adapters.
    pub fn build_matrix() -> Vec<AdapterMatrixEntry> {
        let adapter_ids = ["prism_node", "prism_dot_net", "prism_c", "prism_ruby_rails"];
        adapter_ids
            .iter()
            .filter_map(|id| {
                let manifest = Self::get_manifest(id)?;
                let digest = manifest.compute_manifest_digest().unwrap_or_default();
                Some(AdapterMatrixEntry {
                    adapter_id: manifest.adapter_id,
                    language: manifest.language,
                    tier: manifest.tier,
                    manifest_digest: digest,
                    tcb_status: "OUTSIDE_PROOF_BOUNDARY (UNTRUSTED_ADAPTER)".to_string(),
                    conformance_verdict: match manifest.tier {
                        AdapterTier::Verified => "VERIFIED_SEMANTICS",
                        AdapterTier::Validated => "VALIDATED_DIFFERENTIAL_REPLAY",
                        AdapterTier::AdapterOnly => "MARSHALING_ONLY_UNVERIFIED",
                    }.to_string(),
                })
            })
            .collect()
    }
}
