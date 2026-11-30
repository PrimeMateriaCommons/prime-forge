//! Bot-Stratum Resource Budgeting and Monotonic Quota Accounting.
//!
//! Complies with ADR-0040 (Phase 0 Foundations, Threat Model & TCB Boundary Declaration).
//! Defines `BotBudgetPolicy`, `BotInvocationQuota`, and runtime tracking state to ensure
//! unverified external host interactions cannot exceed statically or dynamically bounded quotas.

use serde::{Deserialize, Serialize};

/// Error states encountered during bot-stratum budget enforcement.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum BudgetError {
    /// Total external host call count exceeded allocated limit.
    InvocationLimitExceeded { limit: u64, requested: u64 },
    /// Memory ingress limit exceeded.
    IngressBytesLimitExceeded { limit: u64, requested: u64 },
    /// Memory egress limit exceeded.
    EgressBytesLimitExceeded { limit: u64, requested: u64 },
    /// Execution fuel / step count exhausted.
    FuelExhausted { allocated: u64, consumed: u64 },
    /// Unauthorized host call symbol attempted.
    UnauthorizedSymbol(String),
}

impl std::fmt::Display for BudgetError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::InvocationLimitExceeded { limit, requested } => {
                write!(f, "Invocation limit exceeded: limit={}, requested={}", limit, requested)
            }
            Self::IngressBytesLimitExceeded { limit, requested } => {
                write!(f, "Ingress bytes limit exceeded: limit={}, requested={}", limit, requested)
            }
            Self::EgressBytesLimitExceeded { limit, requested } => {
                write!(f, "Egress bytes limit exceeded: limit={}, requested={}", limit, requested)
            }
            Self::FuelExhausted { allocated, consumed } => {
                write!(f, "Fuel exhausted: allocated={}, consumed={}", allocated, consumed)
            }
            Self::UnauthorizedSymbol(sym) => {
                write!(f, "Unauthorized host symbol: {}", sym)
            }
        }
    }
}

impl std::error::Error for BudgetError {}

/// Declared static budget limits for a bot-stratum module or component.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BotBudgetPolicy {
    /// Maximum allowed host invocations during execution lifetime.
    pub max_invocations: u64,
    /// Maximum inbound payload size (in bytes) across all calls.
    pub max_ingress_bytes: u64,
    /// Maximum outbound payload size (in bytes) across all calls.
    pub max_egress_bytes: u64,
    /// Maximum compute fuel allocated.
    pub fuel_limit: u64,
    /// Whitelist of permitted external host symbols.
    pub permitted_symbols: Vec<String>,
}

impl Default for BotBudgetPolicy {
    fn default() -> Self {
        Self {
            max_invocations: 1_000,
            max_ingress_bytes: 4 * 1024 * 1024, // 4 MiB
            max_egress_bytes: 4 * 1024 * 1024,  // 4 MiB
            fuel_limit: 10_000_000,
            permitted_symbols: vec![
                "host_read".to_string(),
                "host_write".to_string(),
                "host_clock_now".to_string(),
            ],
        }
    }
}

/// Dynamic tracker recording consumed quota during execution.
#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct BotBudgetTracker {
    /// Invocations consumed so far.
    pub invocations_consumed: u64,
    /// Ingress bytes received so far.
    pub ingress_bytes_consumed: u64,
    /// Egress bytes sent so far.
    pub egress_bytes_consumed: u64,
    /// Fuel units consumed so far.
    pub fuel_consumed: u64,
}

impl BotBudgetTracker {
    /// Create new clean tracker with zero consumed resources.
    pub fn new() -> Self {
        Self::default()
    }

    /// Charge fuel units, checking against policy limit.
    pub fn charge_fuel(&mut self, units: u64, policy: &BotBudgetPolicy) -> Result<(), BudgetError> {
        let next = self.fuel_consumed.saturating_add(units);
        if next > policy.fuel_limit {
            return Err(BudgetError::FuelExhausted {
                allocated: policy.fuel_limit,
                consumed: next,
            });
        }
        self.fuel_consumed = next;
        Ok(())
    }

    /// Record host invocation and enforce limits.
    pub fn record_host_call(
        &mut self,
        symbol: &str,
        ingress_bytes: u64,
        egress_bytes: u64,
        policy: &BotBudgetPolicy,
    ) -> Result<(), BudgetError> {
        // 1. Symbol whitelist verification
        if !policy.permitted_symbols.iter().any(|s| s == symbol) {
            return Err(BudgetError::UnauthorizedSymbol(symbol.to_string()));
        }

        // 2. Invocations counter check
        let next_invocations = self.invocations_consumed.saturating_add(1);
        if next_invocations > policy.max_invocations {
            return Err(BudgetError::InvocationLimitExceeded {
                limit: policy.max_invocations,
                requested: next_invocations,
            });
        }

        // 3. Ingress bytes check
        let next_ingress = self.ingress_bytes_consumed.saturating_add(ingress_bytes);
        if next_ingress > policy.max_ingress_bytes {
            return Err(BudgetError::IngressBytesLimitExceeded {
                limit: policy.max_ingress_bytes,
                requested: next_ingress,
            });
        }

        // 4. Egress bytes check
        let next_egress = self.egress_bytes_consumed.saturating_add(egress_bytes);
        if next_egress > policy.max_egress_bytes {
            return Err(BudgetError::EgressBytesLimitExceeded {
                limit: policy.max_egress_bytes,
                requested: next_egress,
            });
        }

        // Apply state updates
        self.invocations_consumed = next_invocations;
        self.ingress_bytes_consumed = next_ingress;
        self.egress_bytes_consumed = next_egress;
        Ok(())
    }

    /// Check if current consumption is strictly within policy bounds.
    pub fn is_within_policy(&self, policy: &BotBudgetPolicy) -> bool {
        self.invocations_consumed <= policy.max_invocations
            && self.ingress_bytes_consumed <= policy.max_ingress_bytes
            && self.egress_bytes_consumed <= policy.max_egress_bytes
            && self.fuel_consumed <= policy.fuel_limit
    }
}
