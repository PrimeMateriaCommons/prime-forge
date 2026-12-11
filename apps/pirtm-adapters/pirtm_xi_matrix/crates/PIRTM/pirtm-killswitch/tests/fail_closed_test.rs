use pirtm_killswitch::{
    kill_fires, kill_clear_is_safe, request_arm, request_disarm,
    GovTelemetry, KillContext, KillError, KillState,
};

#[test]
fn test_contraction_breach_triggers_kill() {
    // Synthetic breach: margin <= 0 corresponds to gamma >= 1.0
    let breach_telemetry = GovTelemetry {
        energy_milli: 0,
        margin_milli: -50, // contractivity lost (gamma = 1.05)
        uncertified_primes: 0,
    };

    assert!(kill_fires(&breach_telemetry), "Contractivity loss must trigger SIG_GOV_KILL");
    assert!(!kill_clear_is_safe(&breach_telemetry), "Breached state must not be clear");
}

#[test]
fn test_energy_floor_breach_triggers_kill() {
    let breach_telemetry = GovTelemetry {
        energy_milli: -701, // below -700 floor
        margin_milli: 100,
        uncertified_primes: 0,
    };

    assert!(kill_fires(&breach_telemetry), "Energy floor breach must trigger SIG_GOV_KILL");
}

#[test]
fn test_uncertified_prime_triggers_kill() {
    let breach_telemetry = GovTelemetry {
        energy_milli: 0,
        margin_milli: 100,
        uncertified_primes: 1, // uncertified prime on execution path
    };

    assert!(kill_fires(&breach_telemetry), "Uncertified prime must trigger SIG_GOV_KILL");
}

#[test]
fn test_arming_is_token_free_and_disarm_fails_closed() {
    // Any actor can arm (token-free, even with hsm_signature_valid = false)
    assert_eq!(request_arm(KillContext { hsm_signature_valid: false }), Ok(KillState::Armed));

    // Disarm fails closed without HSM signature
    let invalid_ctx = KillContext { hsm_signature_valid: false };
    assert_eq!(
        request_disarm(invalid_ctx),
        Err(KillError::HsmSignatureRequired),
        "Disarm without HSM signature must fail closed"
    );

    // Disarm succeeds with valid HSM signature
    let valid_ctx = KillContext { hsm_signature_valid: true };
    assert_eq!(request_disarm(valid_ctx), Ok(KillState::Disarmed));
}
