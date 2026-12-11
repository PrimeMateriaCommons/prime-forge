//! Deterministic binary gate (`ACCEPT` / `HALT`) serving as the ADR-0064
//! deterministic floor beneath optional TypeSafe AI escalation.
//!
//! # Threshold Provenance
//! - `rho < 1.0`, `lipschitz_k <= 1.0`, `xi_norm <= 1.0`: classical Banach /
//!   operator contractivity bounds (declared, not derived from `SpiralCore/Core.lean`).
//! - `coherence_score >= 0.95`: declared, not derived.
//! - `pas >= 75`, `drift <= 10`: aligned with `MTPI_Core.sol` and
//!   `SpiralCore/Core.lean:57-94` (`thetaEmit = 75`, `epsilonDrift = 10`).
//! - `attestation_digest`: 64-char hex shape check (256-bit Poseidon commitment
//!   or SHA-256 `.av` content_hash); cryptographic/circuit validity is checked upstream.
//! - `attestation_revoked`: checked against a caller-supplied local snapshot
//!   (no network/RPC); freshness is bounded by the caller's snapshot epoch.
//!
//! # Does Not Establish
//! - Does not verify the contractivity theorem; evaluates bounds on given values.
//! - Does not check live on-chain revocation; relies on caller-supplied snapshot.
//! - Does not establish provenance of declared thresholds (`rho`, `lipschitz_k`, `xi_norm`, `coherence_score`).
//! - Does not replace TypeSafe AI's calibrated layer; it is the deterministic fallback beneath it.
//!
//! # CSL vs ALP split (enforcement points, verified 2026-12-11)
//! - `decide()` below is the CSL/contractivity path only (rho, demarcation,
//!   attestation shape, MTPI). It never calls `verify_alp_gate`.
//! - `verify_alp_gate` is the separate quantum enforcement point
//!   (constants parity, `unstable_array`, quote shape).
//! - The CLI (`main.rs`) enforces ALP iff the manifest carries a parseable
//!   `q_sqd:` block; manifests without one take the `decide()` path only.
//! - `av-cli check --quantum` forwards `--quantum` to an external
//!   `av-schema-validate` binary; that binary is not in this tree or on
//!   PATH (checked 2026-12-11), so the verified local surface is this crate.

pub mod operator_atlas;
pub use operator_atlas::{evaluate_csl_gate, OperatorSpec, DEFAULT_OPERATOR_ATLAS};

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum GateDecision {
    Accept,
    Halt(Vec<String>),
}

#[derive(Debug, Clone)]
pub struct ProgramCandidate {
    pub id: String,
    // Contractivity (declared, not derived)
    pub rho: f64,
    pub lipschitz_k: f64,
    pub xi_norm: f64,
    // Demarcation
    pub epistemic_tier: String,
    pub has_sorry_ax: bool,
    pub kani_unwind_ok: bool,
    // AttestationRegistry (local snapshot, shape check)
    pub attestation_digest: String,
    pub signer_id: String,
    pub attestation_revoked: bool,
    // MTPI_Core (aligned with MTPI_Core.sol: pas >= 75, drift <= 10)
    pub mtpi_epoch: u64,
    pub coherence_score: f64,
    pub pas: u64,
    pub drift: u64,
}

impl ProgramCandidate {
    pub fn valid_default(id: &str) -> Self {
        Self {
            id: id.to_string(),
            rho: 0.85,
            lipschitz_k: 0.92,
            xi_norm: 0.99,
            epistemic_tier: "S".to_string(),
            has_sorry_ax: false,
            kani_unwind_ok: true,
            attestation_digest: "a".repeat(64),
            signer_id: "uor-ci-signer".to_string(),
            attestation_revoked: false,
            mtpi_epoch: 1,
            coherence_score: 0.98,
            pas: 80,
            drift: 5,
        }
    }
}

pub fn evaluate_contractivity(c: &ProgramCandidate, faults: &mut Vec<String>) {
    if !(c.rho.is_finite() && c.rho >= 0.0 && c.rho < 1.0) {
        faults.push(format!("CONTRACTIVITY_RHO: rho={} must be in [0, 1)", c.rho));
    }
    if !(c.lipschitz_k.is_finite() && c.lipschitz_k >= 0.0 && c.lipschitz_k <= 1.0) {
        faults.push(format!("CONTRACTIVITY_LIPSCHITZ: k={} must be in [0, 1]", c.lipschitz_k));
    }
    if !(c.xi_norm.is_finite() && c.xi_norm >= 0.0 && c.xi_norm <= 1.0) {
        faults.push(format!("CONTRACTIVITY_XI_NORM: ||Xi||={} must be in [0, 1]", c.xi_norm));
    }
}

pub fn evaluate_demarc(c: &ProgramCandidate, faults: &mut Vec<String>) {
    if !matches!(c.epistemic_tier.as_str(), "S" | "A" | "H" | "C") {
        faults.push(format!("DEMARC_TIER: invalid epistemic tier '{}'", c.epistemic_tier));
    }
    if c.has_sorry_ax {
        faults.push("DEMARC_SORRY_AX: sorryAx detected in formal proof".to_string());
    }
    if !c.kani_unwind_ok {
        faults.push("DEMARC_KANI_UNWIND: Kani bounded unwind check failed".to_string());
    }
}

pub fn evaluate_attestation_registry(c: &ProgramCandidate, faults: &mut Vec<String>) {
    let is_hex64 = c.attestation_digest.len() == 64
        && c.attestation_digest.chars().all(|ch| ch.is_ascii_hexdigit());
    if !is_hex64 {
        faults.push("ATTESTATION_DIGEST: must be 64-char hex digest".to_string());
    }
    if c.signer_id.trim().is_empty() {
        faults.push("ATTESTATION_SIGNER: signer_id is empty".to_string());
    }
    if c.attestation_revoked {
        faults.push("ATTESTATION_REVOKED: attestation has been revoked".to_string());
    }
}

pub fn evaluate_mtpi_core(c: &ProgramCandidate, faults: &mut Vec<String>) {
    if c.mtpi_epoch == 0 {
        faults.push("MTPI_EPOCH: mtpi_epoch must be > 0".to_string());
    }
    if !(c.coherence_score.is_finite() && c.coherence_score >= 0.95) {
        faults.push(format!("MTPI_COHERENCE: score={} < 0.95", c.coherence_score));
    }
    if c.pas < 75 {
        faults.push(format!("MTPI_PAS: pas={} < 75", c.pas));
    }
    if c.drift > 10 {
        faults.push(format!("MTPI_DRIFT: drift={} > 10", c.drift));
    }
}

pub fn decide(c: &ProgramCandidate) -> GateDecision {
    let mut faults = Vec::new();
    evaluate_contractivity(c, &mut faults);
    evaluate_demarc(c, &mut faults);
    evaluate_attestation_registry(c, &mut faults);
    evaluate_mtpi_core(c, &mut faults);
    if faults.is_empty() {
        GateDecision::Accept
    } else {
        GateDecision::Halt(faults)
    }
}

// sqd constants validated via manifest-level values (B=50, lambda=2.0*1e4)

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct QSqdBlock {
    pub b: u32,
    pub lambda_scaled: u32,
    pub unstable_array: Vec<u32>,
    pub tpm_quote: String,
}

/// ALP quantum enforcement point (separate from `decide()`).
/// `tpm_quote` is a SHAPE check only (non-empty, != "synthetic"): no TPM
/// verification is performed here; a digest placeholder satisfies the
/// shape check, and hardware attestation is NOT established by this gate.
pub fn verify_alp_gate(q_sqd: &QSqdBlock) -> Result<(), String> {
    if q_sqd.b != 50 || q_sqd.lambda_scaled != 20000 {
        return Err("SILENCE_CONSTANTS_PARITY_MISMATCH".into());
    }
    if !q_sqd.unstable_array.is_empty() {
        return Err("SILENCE_QUANTUM_NOISE".into());
    }
    if q_sqd.tpm_quote.is_empty() || q_sqd.tpm_quote == "synthetic" {
        return Err("SILENCE_QUANTUM_HARDWARE_TAMPERED".into());
    }
    Ok(())
}

pub fn parse_q_sqd(text: &str) -> Option<QSqdBlock> {
    // Minimal line-based parser for the q_sqd: block in an .av manifest.
    let mut in_block = false;
    let mut b = None;
    let mut lambda = None;
    let mut unstable: Vec<u32> = Vec::new();
    let mut tpm = String::new();
    for line in text.lines() {
        let t = line.trim();
        if t == "q_sqd:" { in_block = true; continue; }
        if in_block {
            if t.is_empty() || t == "end:" || t == "meta:" { break; }
            if let Some(v) = t.strip_prefix("b:") {
                b = v.trim().parse().ok();
            } else if let Some(v) = t.strip_prefix("lambda_scaled:") {
                lambda = v.trim().parse().ok();
            } else if let Some(v) = t.strip_prefix("unstable_array:") {
                let v = v.trim();
                if v == "[]" { unstable.clear(); }
                else {
                    let inner = v.trim_start_matches('[').trim_end_matches(']');
                    unstable = inner.split(',').filter_map(|s| s.trim().parse().ok()).collect();
                }
            } else if let Some(v) = t.strip_prefix("tpm_quote:") {
                tpm = v.trim().trim_matches('"').to_string();
            }
        }
    }
    Some(QSqdBlock {
        b: b?,
        lambda_scaled: lambda?,
        unstable_array: unstable,
        tpm_quote: tpm,
    })
}
