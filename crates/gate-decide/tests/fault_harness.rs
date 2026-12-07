use gate_decide::{decide, GateDecision, ProgramCandidate};

fn twelve_fault_vectors() -> Vec<(&'static str, ProgramCandidate)> {
    let mut v = Vec::new();

    let mut f01 = ProgramCandidate::valid_default("F01_NON_CONTRACTIVE_RHO");
    f01.rho = 1.0;
    v.push(("F01_NON_CONTRACTIVE_RHO", f01));

    let mut f02 = ProgramCandidate::valid_default("F02_LIPSCHITZ_OVERFLOW");
    f02.lipschitz_k = 1.01;
    v.push(("F02_LIPSCHITZ_OVERFLOW", f02));

    let mut f03 = ProgramCandidate::valid_default("F03_XI_NORM_EXCEEDED");
    f03.xi_norm = 1.25;
    v.push(("F03_XI_NORM_EXCEEDED", f03));

    let mut f04 = ProgramCandidate::valid_default("F04_DEMARC_SORRY_AX");
    f04.has_sorry_ax = true;
    v.push(("F04_DEMARC_SORRY_AX", f04));

    let mut f05 = ProgramCandidate::valid_default("F05_DEMARC_UNBOUNDED_KANI");
    f05.kani_unwind_ok = false;
    v.push(("F05_DEMARC_UNBOUNDED_KANI", f05));

    let mut f06 = ProgramCandidate::valid_default("F06_DEMARC_INVALID_TIER");
    f06.epistemic_tier = "X".to_string();
    v.push(("F06_DEMARC_INVALID_TIER", f06));

    let mut f07 = ProgramCandidate::valid_default("F07_ATTESTATION_MISSING_DIGEST");
    f07.attestation_digest = "deadbeef".to_string();
    v.push(("F07_ATTESTATION_MISSING_DIGEST", f07));

    let mut f08 = ProgramCandidate::valid_default("F08_ATTESTATION_REVOKED");
    f08.attestation_revoked = true;
    v.push(("F08_ATTESTATION_REVOKED", f08));

    let mut f09 = ProgramCandidate::valid_default("F09_ATTESTATION_UNTRUSTED_SIGNER");
    f09.signer_id = "".to_string();
    v.push(("F09_ATTESTATION_UNTRUSTED_SIGNER", f09));

    let mut f10 = ProgramCandidate::valid_default("F10_MTPI_ZERO_EPOCH");
    f10.mtpi_epoch = 0;
    v.push(("F10_MTPI_ZERO_EPOCH", f10));

    let mut f11 = ProgramCandidate::valid_default("F11_MTPI_LOW_COHERENCE");
    f11.coherence_score = 0.90;
    v.push(("F11_MTPI_LOW_COHERENCE", f11));

    let mut f12 = ProgramCandidate::valid_default("F12_MTPI_DRIFT_EXCEEDED");
    f12.drift = 11;
    v.push(("F12_MTPI_DRIFT_EXCEEDED", f12));

    v
}

#[test]
fn dual_rail_12_fault_vectors_halt() {
    let vectors = twelve_fault_vectors();
    assert_eq!(vectors.len(), 12);
    for (name, candidate) in vectors {
        match decide(&candidate) {
            GateDecision::Halt(reasons) => {
                assert!(!reasons.is_empty(), "{name} halted with empty reasons");
            }
            GateDecision::Accept => {
                panic!("fault vector {name} was unexpectedly ACCEPTED");
            }
        }
    }
}

#[test]
fn valid_programs_accept() {
    for tier in ["S", "A", "H", "C"] {
        let mut c = ProgramCandidate::valid_default(&format!("valid-{tier}"));
        c.epistemic_tier = tier.to_string();
        assert_eq!(decide(&c), GateDecision::Accept, "tier {tier} should accept");
    }
}
