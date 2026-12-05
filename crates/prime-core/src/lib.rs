//! # PRIME Core Foundations Library
//!
//! Provides the canonical data models, formal abstract syntax tree (AST),
//! Certificate v0 serialization, and bot-stratum budget accounting in strict
//! adherence with ADR-0040 (Phase 0 Foundations, Threat Model & TCB Boundary Declaration).

pub mod adapters;
pub mod budget;
pub mod cert;
pub mod composition;
pub mod conformance;
pub mod domain_demo;
pub mod federated_release;
pub mod fuzzing;
pub mod governance;
pub mod holo;
pub mod ir;
pub mod refinement;
pub mod sentinel;
pub mod standardization;
pub mod wasm;
pub mod verification_layer;
pub mod differential;

pub use adapters::{
    AdapterManifest, AdapterMatrixEntry, AdapterRegistry, AdapterTier, HostEnvironmentAbi,
};
pub use budget::{BotBudgetPolicy, BotBudgetTracker, BudgetError};
pub use cert::{CertificateV0, DischargedObligation, HostAssumptionManifest, CERTIFICATE_V0_FORMAT_VERSION};
pub use differential::{run_differential, standard_corpus};
pub use domain_demo::{
    ControlState, CrossStackComparator, CrossStackDivergenceReport, SpectralDynamicsSystem,
};
pub use federated_release::{
    AuditorSignature, FederatedReleaseOrchestrator, MultiPartyAttestationQuorum,
    QuorumVerificationReport, ReleaseManifest,
};
pub use governance::{
    AdversarialRedTeamHarness, PagePermissions, PwehMonitor, RedTeamTestReport, WardAlertLevel,
    WardMonitor,
};
pub use holo::HoloPackage;
pub use ir::{
    BinaryOp, FixedPointScalar, IrExpr, IrFunction, IrInstruction, IrModule, MemoryDescriptor,
    Stratum, UnaryOp, MAX_FIXED_POINT, MIN_FIXED_POINT, SCALE_GOLDILOCKS,
    SCALE_GOLDILOCKS_EXPONENT,
};
pub use sentinel::{
    BackendNegativeTestResult, ExpandedSentinelGateReport, SentinelGate, SpectralBatteryReport,
    SpectralTestCase, SpectralVerdict,
};
pub use wasm::{CoreWasmBackend, WasmCompilationOutput, WasmTargetConfig};

pub use conformance::{
    AdapterConformanceSummary, ConformanceSuiteReport, ContractivityVector,
    ContractivityVerdict, DivergenceDisclosureLog, DivergenceDisposition,
    FixedPointTestVector, ValidCallVector, run_conformance_suite,
};
pub use fuzzing::{
    BotBudgetExhaustionCase, DeterministicFuzzGen, FuzzingSuiteReport, FuzzSeverity,
    PolyglotCarrierFormat, WasmFuzzMutation, run_fuzzing_suite,
};
pub use composition::{
    check_composition, canonical_composition_receipt, ConeAuditSummary, ConeAuditVerdict,
    CompositionError, CompositionVerdict, Gate3ReceiptVerdict, ModuleSpectralDescriptor, ProofReceipt,
};
pub use refinement::{RefinementFragment, RefinementVerificationReport};
pub use standardization::{
    ExternalAuditProtocolReport, PrimeSpecificationStandard, SbomFormat, SbomPackage,
    SlsaBuilderIdentity, SlsaMaterial, SlsaProvenanceAttestation, SlsaSubject, StandardizedSbom,
};
pub use verification_layer::{CostModelV1, EmpiricalSelector, FeasibilityOracle, FeasibilityVerdict};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_scale_goldilocks_invariants() {
        assert_eq!(SCALE_GOLDILOCKS, 1_099_511_627_776i128);
        assert_eq!(FixedPointScalar::ONE.0, SCALE_GOLDILOCKS);
        assert_eq!(FixedPointScalar::ZERO.0, 0);

        let half = FixedPointScalar(SCALE_GOLDILOCKS / 2);
        let doubled = half.checked_add(half).expect("addition overflow");
        assert_eq!(doubled, FixedPointScalar::ONE);
        assert!(doubled.is_contractive());

        let unit = FixedPointScalar::from_integer(1).expect("unit conversion");
        assert_eq!(unit, FixedPointScalar::ONE);

        let multiplied = unit.checked_mul(half).expect("mul overflow");
        assert_eq!(multiplied, half);
    }

    #[test]
    fn test_certificate_v0_roundtrip_and_hashing() {
        let cert = CertificateV0::new_candidate(
            "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9",
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            "ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb",
            Stratum::Prime,
            HostAssumptionManifest::default(),
            vec![DischargedObligation {
                obligation_id: "banach_contraction_001".to_string(),
                engine: "lean4-kernel".to_string(),
                theorem_statement: "forall x, dist(f(x), x) <= k * dist(x, x0)".to_string(),
                proof_artifact_hash: "f40132b4b45ef130f818ec06306e9f1a27e7f60032e54fb819c9baeeae73be74".to_string(),
            }],
        );

        assert!(cert.validate_schema().is_ok());

        let json = serde_json::to_string_pretty(&cert).expect("serialize cert");
        let deserialized = CertificateV0::from_json_str(&json).expect("deserialize cert");
        assert_eq!(cert, deserialized);

        let hash1 = cert.compute_cert_hash().expect("hash cert");
        let hash2 = deserialized.compute_cert_hash().expect("hash cert");
        assert_eq!(hash1, hash2);
        assert_eq!(hash1.len(), 64);
    }

    #[test]
    fn test_bot_budget_enforcement() {
        let policy = BotBudgetPolicy {
            max_invocations: 2,
            max_ingress_bytes: 100,
            max_egress_bytes: 100,
            fuel_limit: 50,
            permitted_symbols: vec!["host_read".to_string()],
        };

        let mut tracker = BotBudgetTracker::new();

        // Permitted call 1
        assert!(tracker.record_host_call("host_read", 20, 20, &policy).is_ok());
        // Permitted call 2
        assert!(tracker.record_host_call("host_read", 20, 20, &policy).is_ok());

        // Call 3 exceeds invocation quota
        let err = tracker.record_host_call("host_read", 1, 1, &policy).unwrap_err();
        match err {
            BudgetError::InvocationLimitExceeded { limit, requested } => {
                assert_eq!(limit, 2);
                assert_eq!(requested, 3);
            }
            _ => panic!("Expected InvocationLimitExceeded, got {:?}", err),
        }

        // Unauthorized symbol rejection
        let mut tracker2 = BotBudgetTracker::new();
        let unauth_err = tracker2.record_host_call("host_unauthorized", 10, 10, &policy).unwrap_err();
        match unauth_err {
            BudgetError::UnauthorizedSymbol(s) => assert_eq!(s, "host_unauthorized"),
            _ => panic!("Expected UnauthorizedSymbol, got {:?}", unauth_err),
        }
    }

    #[test]
    fn test_core_wasm_compilation_and_sentinel_gate() {
        let module = IrModule {
            id: "test_contractive_unit".to_string(),
            version: "1.0.0".to_string(),
            stratum: Stratum::Prime,
            memory: MemoryDescriptor::default(),
            functions: vec![IrFunction {
                name: "contractive_step".to_string(),
                stratum: Stratum::Prime,
                register_count: 2,
                arg_registers: vec![],
                instructions: vec![
                    IrInstruction::Assign {
                        target_reg: 0,
                        expr: IrExpr::Constant(FixedPointScalar(SCALE_GOLDILOCKS / 2)),
                    },
                    IrInstruction::Return { return_reg: Some(0) },
                ],
            }],
        };

        let config = WasmTargetConfig::default();
        let compiled = CoreWasmBackend::compile_module(&module, &config).expect("compilation");

        assert_eq!(compiled.backend_id, "core-wasm@1");
        assert_eq!(compiled.artifact_hash.len(), 64);
        assert!(!compiled.bytecode.is_empty());

        // Validate bytecode safety via SentinelGate
        assert!(SentinelGate::verify_wasm_binary_safety(&compiled.bytecode).is_ok());

        // Run full expanded Sentinel Gate suite (4-point spectral + backend negatives)
        let expanded_report = SentinelGate::run_expanded_sentinel_suite(&compiled.bytecode);
        assert!(expanded_report.all_passed);
        assert_eq!(expanded_report.spectral_battery.tests.len(), 4);
        assert!(expanded_report.backend_negatives.len() >= 4);
    }

    #[test]
    fn test_phase2_domain_demonstration_and_holo_packaging() {
        // 1. Verify spectral admission r(Lambda) < 1 - epsilon
        let dynamics = SpectralDynamicsSystem::default();
        assert!(dynamics.is_spectrally_admissible());

        // 2. Evaluate cross-stack divergence report
        let report = CrossStackComparator::evaluate_domain_demonstration(100);
        assert_eq!(report.iterations, 100);
        assert!(!report.prime_trace_hash.is_empty());
        assert!(report.c_accumulated_drift_epsilon > 0.0);
        assert!(report.dotnet_accumulated_drift_epsilon > 0.0);
        assert!(report.node_accumulated_drift_epsilon > 0.0);
        assert!(report.ruby_accumulated_drift_epsilon > 0.0);

        // 3. Compile sample kernel and bundle into HoloPackage
        let module = IrModule {
            id: "control_kernel_phase2".to_string(),
            version: "1.0.0".to_string(),
            stratum: Stratum::Prime,
            memory: MemoryDescriptor::default(),
            functions: vec![],
        };
        let compiled = CoreWasmBackend::compile_module(&module, &WasmTargetConfig::default()).expect("compile");

        let cert = CertificateV0::new_candidate(
            &compiled.artifact_hash,
            &compiled.ir_hash,
            "source_cone_hash_phase2",
            Stratum::Prime,
            HostAssumptionManifest::default(),
            vec![DischargedObligation {
                obligation_id: "spectral_radius_admissibility_proof".to_string(),
                engine: "lean4-kernel".to_string(),
                theorem_statement: "r(Lambda) < 1.0 - epsilon".to_string(),
                proof_artifact_hash: "proof_hash_spectral_admissibility".to_string(),
            }],
        );

        let pkg = HoloPackage::new(
            "robotics_controller_prime",
            "1.0.0",
            compiled.bytecode,
            cert,
            vec!["lean4: theorem contractivity_spectral_bound : r(Lambda) < 1 - eps := by decide".to_string()],
        );

        // Verify package integrity
        assert!(pkg.verify_integrity().is_ok());

        // Serialize and deserialize package
        let pkg_bytes = pkg.serialize_package().expect("serialize holo");
        let restored_pkg = HoloPackage::deserialize_package(&pkg_bytes).expect("deserialize holo");
        assert_eq!(pkg, restored_pkg);
        assert!(restored_pkg.verify_integrity().is_ok());
    }

    #[test]
    fn test_phase3_governance_hardening_and_red_team_battery() {
        // 1. WardMonitor thresholds: Nominal, Warning, HaltBreach
        let mut ward = WardMonitor::default();
        let nominal_rho = FixedPointScalar((SCALE_GOLDILOCKS * 50) / 100); // 0.50
        assert_eq!(ward.observe_step(nominal_rho).unwrap(), WardAlertLevel::Nominal);

        let warn_rho = FixedPointScalar((SCALE_GOLDILOCKS * 90) / 100); // 0.90
        assert_eq!(ward.observe_step(warn_rho).unwrap(), WardAlertLevel::Warning);

        let halt_rho = FixedPointScalar(SCALE_GOLDILOCKS); // 1.00
        assert!(ward.observe_step(halt_rho).is_err());
        assert_eq!(ward.kill_events, 1);
        assert!(ward.last_kill_latency_micros < 5000); // Latency < 5ms

        // 2. PWEH Monitor
        let mut pweh = PwehMonitor::default();
        assert!(pweh.record_path_divergence(10.0).is_ok());
        assert!(pweh.record_path_divergence(95.0).is_err()); // Exceeds Xi_max 100.0

        // 3. W^X Memory Protection
        let rx_page = PagePermissions { readable: true, writable: false, executable: true };
        assert!(rx_page.is_wx_compliant());
        let rw_page = PagePermissions { readable: true, writable: true, executable: false };
        assert!(rw_page.is_wx_compliant());
        let rwx_page = PagePermissions { readable: true, writable: true, executable: true };
        assert!(!rwx_page.is_wx_compliant());

        // 4. Adversarial Red-Team Security Battery
        let red_team_report = AdversarialRedTeamHarness::run_security_battery();
        assert!(red_team_report.all_passed);
        assert!(red_team_report.unauthorized_mmap_blocked);
        assert!(red_team_report.non_contractive_jump_halted);
        assert!(red_team_report.rwx_page_rejected);
        assert!(red_team_report.untrusted_syscall_trapped);
    }

    #[test]
    fn test_phase4_adapters_demotion_and_bot_budget_enforcement() {
        // 1. Adapter Tier and Classification checks
        let node_manifest = AdapterRegistry::get_manifest("prism_node").expect("node manifest");
        assert_eq!(node_manifest.tier, AdapterTier::AdapterOnly);
        assert_eq!(node_manifest.tier.as_str(), "adapter-only");
        assert!(node_manifest.validate_claims().is_ok());

        let c_manifest = AdapterRegistry::get_manifest("prism_c").expect("c manifest");
        assert_eq!(c_manifest.tier, AdapterTier::Validated);
        assert_eq!(c_manifest.tier.as_str(), "validated");
        assert!(c_manifest.validate_claims().is_ok());

        // Invariant: Non-core-wasm cannot claim Verified tier
        let mut illegal_manifest = node_manifest.clone();
        illegal_manifest.tier = AdapterTier::Verified;
        assert!(illegal_manifest.validate_claims().is_err());

        // 2. Monotonic Bot-Budget enforcement
        let mut tracker = BotBudgetTracker::default();
        let invoke_res = AdapterRegistry::execute_budgeted_host_call(
            &node_manifest,
            &mut tracker,
            "node_invoke",
            100,
            512,
            512,
        );
        assert!(invoke_res.is_ok());
        assert_eq!(tracker.invocations_consumed, 1);
        assert_eq!(tracker.ingress_bytes_consumed, 512);

        // Reject unauthorized host symbol
        let unauth_res = AdapterRegistry::execute_budgeted_host_call(
            &node_manifest,
            &mut tracker,
            "unauthorized_exec",
            100,
            0,
            0,
        );
        assert!(matches!(unauth_res, Err(BudgetError::UnauthorizedSymbol(_))));

        // Exceed budget limit
        let mut small_policy_manifest = node_manifest.clone();
        small_policy_manifest.budget_policy.max_invocations = 1;
        let mut strict_tracker = BotBudgetTracker::default();
        assert!(AdapterRegistry::execute_budgeted_host_call(
            &small_policy_manifest,
            &mut strict_tracker,
            "node_invoke",
            50,
            10,
            10,
        ).is_ok());
        let overflow_res = AdapterRegistry::execute_budgeted_host_call(
            &small_policy_manifest,
            &mut strict_tracker,
            "node_invoke",
            50,
            10,
            10,
        );
        assert!(matches!(overflow_res, Err(BudgetError::InvocationLimitExceeded { .. })));

        // 3. Per-Language Verification Matrix verification
        let matrix = AdapterRegistry::build_matrix();
        assert_eq!(matrix.len(), 4);
        for entry in matrix {
            assert!(!entry.manifest_digest.is_empty());
            assert_eq!(entry.tcb_status, "OUTSIDE_PROOF_BOUNDARY (UNTRUSTED_ADAPTER)");
        }
    }

    #[test]
    fn test_phase5_cross_language_conformance_and_differential_fuzzing() {
        // ── 1. Cross-Language Fixed-Point Determinism ───────────────────────────
        let report = run_conformance_suite();

        // Every fixed-point vector passes bit-for-bit
        assert_eq!(
            report.fixed_point_passed, report.fixed_point_total,
            "Fixed-point determinism: {}/{} passed — divergences: {:?}",
            report.fixed_point_passed, report.fixed_point_total, report.divergences
        );

        // The mandatory Sentinel Gate four-point battery is covered in CV-001..CV-004
        // CV-001: ||G||_1 = 0.5 → Accept
        // CV-002: ||G||_1 = 1.0 → RejectBoundary
        // CV-003: ||G||_1 = 1.0 - 10^-6 → Accept
        // CV-004: ||G||_1 = 2.0 → Reject
        assert_eq!(
            report.contractivity_passed, report.contractivity_total,
            "Contractivity parity: {}/{} passed — divergences: {:?}",
            report.contractivity_passed, report.contractivity_total, report.divergences
        );

        // All stratum ValidCall parity vectors pass
        assert_eq!(
            report.valid_call_passed, report.valid_call_total,
            "ValidCall parity: {}/{} passed — divergences: {:?}",
            report.valid_call_passed, report.valid_call_total, report.divergences
        );

        assert!(report.all_passed, "Conformance suite divergences: {:?}", report.divergences);

        // ── 2. Adapter Conformance Summaries ───────────────────────────────────
        let summaries = AdapterConformanceSummary::build_all();
        assert!(AdapterConformanceSummary::all_conformant(&summaries),
            "Some adapters have open divergences");
        // All five adapters represented
        assert_eq!(summaries.len(), 5);

        // ── 3. Divergence Disclosure Log — zero open entries at release ────────
        let mut disclosure = DivergenceDisclosureLog::new();
        // No open entries: clean slate
        assert!(!disclosure.has_open_divergences());
        // Record a patched item (historical — does not block release)
        disclosure.record(
            "FP-003", "prism_ruby_rails",
            DivergenceDisposition::Patched,
            "MRI rounding on half-unit addition was fixed in ruby adapter v1.1.2",
        );
        assert!(!disclosure.has_open_divergences());
        assert!(disclosure.open_adapters().is_empty());

        // ── 4. Wasm Structural Fuzzing (wasm-smith analogue) ───────────────────
        let fuzz_report = run_fuzzing_suite();

        // Zero unresolved High-severity wasm findings — ADR-0045 §2 pass criterion
        assert_eq!(
            fuzz_report.wasm_high_severity_failures, 0,
            "Unresolved High-severity wasm findings: {:?}", fuzz_report.findings
        );
        assert_eq!(
            fuzz_report.wasm_passed, fuzz_report.wasm_total,
            "Wasm fuzz: {}/{} passed — {:?}", fuzz_report.wasm_passed, fuzz_report.wasm_total,
            fuzz_report.findings
        );

        // ── 5. Polyglot Carrier Differential Fuzzing ───────────────────────────
        assert_eq!(
            fuzz_report.polyglot_passed, fuzz_report.polyglot_total,
            "Polyglot fuzz: {}/{} passed — {:?}", fuzz_report.polyglot_passed,
            fuzz_report.polyglot_total, fuzz_report.findings
        );

        // ── 6. Bot-Budget Adversarial Exhaustion ───────────────────────────────
        // Adversarial workloads confirm budget enforcement holds under overload
        assert_eq!(
            fuzz_report.bot_budget_passed, fuzz_report.bot_budget_total,
            "Bot-budget exhaustion: {}/{} passed — {:?}",
            fuzz_report.bot_budget_passed, fuzz_report.bot_budget_total, fuzz_report.findings
        );

        assert!(fuzz_report.all_passed,
            "Fuzzing suite failures: {:?}", fuzz_report.findings);
    }

    #[test]
    fn test_phase6_formal_verification_deepening_composition_and_refinement() {
        // ── 1. Machine-Checked Modular Contractivity Composition Theorem ──────
        let epsilon = SCALE_GOLDILOCKS / 100; // ε = 0.01

        let m1 = ModuleSpectralDescriptor {
            module_id: "mod_filter_a".to_string(),
            spectral_radius_raw: SCALE_GOLDILOCKS / 2, // 0.50
            epsilon_raw: epsilon,
        };

        let m2 = ModuleSpectralDescriptor {
            module_id: "mod_controller_b".to_string(),
            spectral_radius_raw: (SCALE_GOLDILOCKS * 3) / 4, // 0.75
            epsilon_raw: epsilon,
        };

        let composition_res = check_composition(&m1, &m2, epsilon);
        assert!(composition_res.is_ok(), "Composition failed: {:?}", composition_res);
        let verdict = composition_res.unwrap();
        assert!(verdict.contractive);
        assert!(verdict.epsilon_satisfied);
        // r1 * r2 = 0.5 * 0.75 = 0.375
        let expected_composed = ((SCALE_GOLDILOCKS / 2) * ((SCALE_GOLDILOCKS * 3) / 4)) / SCALE_GOLDILOCKS;
        assert_eq!(verdict.composed_spectral_radius_raw, expected_composed);

        // Composition with non-contractive module fails closed
        let m_bad = ModuleSpectralDescriptor {
            module_id: "mod_divergent".to_string(),
            spectral_radius_raw: SCALE_GOLDILOCKS + 1000,
            epsilon_raw: epsilon,
        };
        assert!(check_composition(&m1, &m_bad, epsilon).is_err());

        // Canonical proof receipt validation
        let receipt = canonical_composition_receipt();
        assert!(receipt.validate().is_ok());

        // ── 2. Trust-Base Cone Audit ──────────────────────────────────────────
        let mut receipts = vec![receipt.clone()];
        // Add a clean auxiliary theorem
        receipts.push(ProofReceipt {
            theorem_name: "PRIME.FixedPoint.scale_preservation".to_string(),
            statement: "∀ x, scale(x) ≤ SCALE_GOLDILOCKS".to_string(),
            axiom_cone: vec!["Quot.sound".to_string()],
            transcript_digest: "b4f2c8e1b7d94051f6e3c9a2847d5b1e2f0a9c3d6e8b4f7a1c5e9d2b6f0a4c81".to_string(),
            gate3_verdict: Gate3ReceiptVerdict::Certified,
        });

        let audit_summary = ConeAuditSummary::from_receipts(&receipts);
        assert_eq!(audit_summary.verdict, ConeAuditVerdict::Clean);
        assert_eq!(audit_summary.theorems_clean, 2);
        assert!(audit_summary.native_decide_violations.is_empty());
        assert!(audit_summary.sorry_ax_violations.is_empty());

        // Audit rejects native_decide violation
        let bad_receipt = ProofReceipt {
            theorem_name: "PRIME.Unsound.native_decide_test".to_string(),
            statement: "unsound".to_string(),
            axiom_cone: vec!["foo.native_decide.ax_1".to_string()],
            transcript_digest: "c4f2c8e1b7d94051f6e3c9a2847d5b1e2f0a9c3d6e8b4f7a1c5e9d2b6f0a4c82".to_string(),
            gate3_verdict: Gate3ReceiptVerdict::Certified,
        };
        let dirty_summary = ConeAuditSummary::from_receipts(&[bad_receipt]);
        assert_eq!(dirty_summary.verdict, ConeAuditVerdict::Violations);
        assert_eq!(dirty_summary.native_decide_violations.len(), 1);

        // ── 3. Reference Core Refinement Proof Verification ───────────────────
        let refinement_report = RefinementVerificationReport::verify_reference_backend();
        assert!(refinement_report.bisimulation_preserved);
        assert_eq!(refinement_report.backend_id, "core-wasm@1");
        assert_eq!(refinement_report.fragments_verified.len(), 4);
        assert!(!refinement_report.refinement_digest.is_empty());

        // ── 4. Layer 1 vs Layer 2 Strict Architectural Separation ─────────────
        let l1_verdict = FeasibilityOracle::verify_feasibility(&m1, Stratum::Prime, 16);
        assert!(l1_verdict.feasible);
        assert!(l1_verdict.contractive);

        let cost_model = CostModelV1::default();
        let candidates = [("plan_fast_unrolled", 120u64), ("plan_compact", 240u64)];
        let best_plan = EmpiricalSelector::select_best_candidate(&candidates, &cost_model).unwrap();
        assert_eq!(best_plan.candidate_id, "plan_fast_unrolled");
        assert_eq!(best_plan.cost_model_version, cost_model.model_version);
    }

    #[test]
    fn test_phase7_reproducibility_slsa_provenance_and_standardization() {
        // ── 1. SLSA Level 3 In-Toto Provenance Attestation ────────────────────
        let materials = vec![
            SlsaMaterial {
                uri: "git+https://github.com/PRIME-Framework/PRIME@refs/heads/main".to_string(),
                digest_sha256: "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9".to_string(),
                digest_blake3: "af1349b9f5f9a1a6a0404dea36dcc9499bcb25c9adc112b7cc9a93cae41f3262".to_string(),
            },
        ];

        let attestation = SlsaProvenanceAttestation::generate_canonical(
            "prime-core-wasm-v1.holo",
            "c3ab8ff13720e8ad9047dd39466b3c8974e592c2fa383d4a3960714caef0c4f2",
            materials,
        );

        assert_eq!(attestation.slsa_level, "SLSA_BUILD_LEVEL_3");
        assert!(attestation.verify_slsa_level3_compliance().is_ok());

        let attestation_digest = attestation.compute_attestation_digest().expect("digest attestation");
        assert_eq!(attestation_digest.len(), 64);

        // Negative check: non-hermetic build fails SLSA Level 3
        let mut non_hermetic = attestation.clone();
        non_hermetic.builder.hermetic_environment = false;
        assert!(non_hermetic.verify_slsa_level3_compliance().is_err());

        // ── 2. Standardized SBOM (SPDX 3.0 & CycloneDX) ───────────────────────
        let packages = vec![
            SbomPackage {
                package_id: "SPDXRef-Package-prime-core".to_string(),
                name: "prime-core".to_string(),
                version: "0.1.0".to_string(),
                supplier: "Organization: UOR Foundation".to_string(),
                license_declared: "Apache-2.0 OR MIT".to_string(),
                sha256_digest: "d5a83b27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcd".to_string(),
                blake3_digest: "f147c4e72b9807785afee48bbb94d27b9934d3e08a52e52d7da7dabfac484efe".to_string(),
            },
        ];

        let sbom = StandardizedSbom::generate_spdx30(packages);
        assert_eq!(sbom.format, SbomFormat::Spdx30);
        assert!(sbom.validate_catalog().is_ok());

        // ── 3. Independent External Audit Protocol ────────────────────────────
        let expected_hash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
        let clean_rebuilt_hash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
        let audit_report = ExternalAuditProtocolReport::run_external_audit(
            clean_rebuilt_hash,
            expected_hash,
            true, // cert valid
            true, // upstream lean 4 clean
        );
        assert!(audit_report.audit_complete);
        assert!(audit_report.clean_room_rebuild_hash_matched);
        assert!(audit_report.standalone_cert_checker_passed);
        assert!(audit_report.upstream_lean_community_clean);

        // ── 4. PRIME Specification & Standards Document ───────────────────────
        let spec = PrimeSpecificationStandard::default();
        assert_eq!(spec.version, "1.0.0");
        assert!(spec.wasm_component_model_aligned);
        assert_eq!(spec.linear_memory_limit_pages, 256);
    }

    #[test]
    fn test_phase8_federated_release_orchestrator_and_quorum_attestation() {
        use crate::ir::MemoryDescriptor;

        let module = IrModule {
            id: "prime_federated_core".to_string(),
            version: "1.0.0".to_string(),
            stratum: Stratum::Prime,
            memory: MemoryDescriptor::default(),
            functions: vec![],
        };

        let compiled = CoreWasmBackend::compile_module(&module, &WasmTargetConfig::default())
            .expect("compile module");

        // 1. Quorum verification: threshold 2 of 2
        let signatures = vec![
            AuditorSignature {
                auditor_id: "auditor_node_alpha".to_string(),
                public_key_id: "ed25519:alpha:1".to_string(),
                signed_digest: compiled.artifact_hash.clone(),
                signature_hex: "abcd1234abcd1234abcd1234abcd1234".to_string(),
            },
            AuditorSignature {
                auditor_id: "auditor_node_beta".to_string(),
                public_key_id: "ed25519:beta:1".to_string(),
                signed_digest: compiled.artifact_hash.clone(),
                signature_hex: "beef5678beef5678beef5678beef5678".to_string(),
            },
        ];

        let quorum = MultiPartyAttestationQuorum::verify_quorum(
            &compiled.artifact_hash,
            &signatures,
            2,
        );
        assert!(quorum.quorum_achieved);
        assert_eq!(quorum.valid_signatures, 2);

        // 2. Orchestrate end-to-end release
        let release = FederatedReleaseOrchestrator::orchestrate_release(
            "v1.0.0-federated",
            &module,
            &signatures,
            2,
        ).expect("orchestrate release");

        assert_eq!(release.release_tag, "v1.0.0-federated");
        assert_eq!(release.gates_passed_count, 10);
        assert!(release.quorum_report.quorum_achieved);
        assert_eq!(release.slsa_provenance.slsa_level, "SLSA_BUILD_LEVEL_3");
        assert!(release.holo_package.verify_integrity().is_ok());

        // 3. Quorum deficit blocks release
        let blocked = FederatedReleaseOrchestrator::orchestrate_release(
            "v1.0.0-unauthorized",
            &module,
            &signatures[0..1], // only 1 of 2 required
            2,
        );
        assert!(blocked.is_err());
    }
}
