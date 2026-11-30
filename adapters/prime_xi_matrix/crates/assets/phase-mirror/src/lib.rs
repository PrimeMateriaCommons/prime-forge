pub mod l0_invariants;
pub mod validator;
pub mod legislative;

pub use l0_invariants::*;
pub use validator::*;
pub use legislative::*;

use phase_mirror_surface::{L0Check, TripleLockMachine};

impl L0Check for State {
    type Input = State;
    type Output = InvariantCheckResult;
    fn check(state: Self::Input) -> Self::Output {
        check_l0_invariants(&state, None)
    }
}

/// Triple-Lock machine wrapper for the desktop governance core.
#[derive(Debug, Clone, Default)]
pub struct DesktopTripleLockMachine {
    pub phase: phase_mirror_surface::TripleLockPhase,
}

impl TripleLockMachine for DesktopTripleLockMachine {
    type Receipt = UnifiedWitness;
    fn advance(&mut self, _witness: &Self::Receipt) -> Result<phase_mirror_surface::TripleLockPhase, phase_mirror_surface::LockError> {
        self.phase = phase_mirror_surface::TripleLockPhase::Completed;
        Ok(self.phase)
    }
    fn current_phase(&self) -> phase_mirror_surface::TripleLockPhase {
        self.phase
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_l0_invariants_pass() {
        let state = State {
            schema_version: "1.0.0".to_string(),
            schema_hash: "f7a8b9c0d1e2f3g4".to_string(),
            permission_bits: 0,
            drift_magnitude: 0.1,
            nonce: Nonce {
                value: "a".repeat(64),
                issued_at: chrono::Utc::now().timestamp_millis(),
            },
            contraction_witness_score: Some(1.0),
        };
        let result = check_l0_invariants(&state, None);
        assert!(result.passed);
    }

    #[test]
    fn test_validator_drift() {
        let config = L0ValidatorConfig::default();
        let validator = L0Validator::new(config);
        let result = validator.validate_drift_magnitude(10.0, 8.0);
        // (10-8)/8 = 0.25 <= 0.5
        assert!(result.passed);
        assert!(result.message.contains("25.0%"));
    }

    #[test]
    fn test_legislative_engine_transition() {
        let initial_state = ConstitutionState {
            epoch: 0,
            last_witness_hash: "GENESIS".to_string(),
            state_root: "0".repeat(64),
            is_lawful: true,
        };
        
        let mut engine = LegislativeEngine::new(initial_state);
        
        let witness = UnifiedWitness {
            version: "1.0.0".to_string(),
            envelope_hash: "HASH_VERIFIED".to_string(),
            proof_artifact: "LEAN_PROOF_HASH_108_CORE".to_string(),
            frozen_state_hash: None,
            signatures: Some(DualSignature {
                owner_sig: "BAA_OWNER_SIG_OK".to_string(),
                governor_sig: "DPA_GOV_SIG_OK".to_string(),
            }),
        };
        
        let result = engine.transition(&witness);
        assert!(result.is_ok(), "Expected Ok, got: {:?}", result.err());
        let new_state = result.unwrap();
        assert_eq!(new_state.epoch, 1);
        assert_eq!(new_state.last_witness_hash, "HASH_VERIFIED");
        assert!(new_state.is_lawful);
        assert_ne!(new_state.state_root, "0".repeat(64));
    }

    #[test]
    fn test_legislative_engine_compliance_gap_blocked() {
        let initial_state = ConstitutionState {
            epoch: 0,
            last_witness_hash: "GENESIS".to_string(),
            state_root: "0".repeat(64),
            is_lawful: true,
        };
        
        let mut engine = LegislativeEngine::new(initial_state);
        
        // Scenario 1: Missing signatures altogether
        let witness_missing = UnifiedWitness {
            version: "1.0.0".to_string(),
            envelope_hash: "HASH_VERIFIED".to_string(),
            proof_artifact: "LEAN_PROOF_HASH_108_CORE".to_string(),
            frozen_state_hash: None,
            signatures: None,
        };
        
        let result_missing = engine.transition(&witness_missing);
        assert!(result_missing.is_err());
        assert!(result_missing.unwrap_err().to_string().contains("Missing governance signatures"));

        // Scenario 2: Signed as MISSING (compliance gap)
        let witness_marked_missing = UnifiedWitness {
            version: "1.0.0".to_string(),
            envelope_hash: "HASH_VERIFIED".to_string(),
            proof_artifact: "LEAN_PROOF_HASH_108_CORE".to_string(),
            frozen_state_hash: None,
            signatures: Some(DualSignature {
                owner_sig: "MISSING".to_string(),
                governor_sig: "DPA_GOV_SIG_OK".to_string(),
            }),
        };
        
        let result_marked_missing = engine.transition(&witness_marked_missing);
        assert!(result_marked_missing.is_err());
        assert!(result_marked_missing.unwrap_err().to_string().contains("Governance signatures (BAA/DPA) unregistered or marked missing"));
    }
}
