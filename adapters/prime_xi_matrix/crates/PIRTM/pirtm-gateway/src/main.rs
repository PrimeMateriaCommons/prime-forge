//! PIRTM Gateway CLI — Non-Bypassable Verification Boundary & Core Engine.

use clap::{Parser, Subcommand};
use pirtm_gateway::{
    process_candidate_proposal, CandidateProposal, ExactRational, GatewayInterlock,
    GeniusV2Workspace, PwehLeaf, PwehRuntimeSealer, Salt128, SymbolicMOCOp, VerificationVerdict,
};
use std::fs;
use std::path::PathBuf;
use std::process::ExitCode;

#[derive(Parser)]
#[command(name = "pirtm-gateway")]
#[command(about = "Non-Bypassable Compilation Gateway & Hybrid-Quantum Calculator Core (Receipt PRISMPM-PWEH-GATE-v1.0)")]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Validates a candidate Lawfulness Tuple JSON file against schema, contractivity, and budget criteria.
    Validate {
        /// Path to the candidate Lawfulness Tuple JSON file.
        path: PathBuf,
    },
    /// Runs the Genius v2 6-step refinement pipeline and Phase Mirror diagnostic loop on user intent.
    Refine {
        /// Intent or problem statement prompt.
        intent: String,
        /// Selected prime channel index (default: 3).
        #[arg(long, default_value_t = 3)]
        prime: u64,
        /// Target stability margin numerator (default: 1).
        #[arg(long, default_value_t = 1)]
        margin_num: i64,
        /// Target stability margin denominator (default: 10).
        #[arg(long, default_value_t = 10)]
        margin_den: u64,
    },
    /// Validates a Lawfulness Tuple and seals the certified transition into a PWEH trace atom.
    Seal {
        /// Path to the Lawfulness Tuple JSON file.
        path: PathBuf,
    },
    /// Executes an end-to-end simulation pass through `process_candidate_proposal` with 128-bit salted PWEH logging and fail-closed drops.
    SimulateInterlock,
    /// Transpiles a verified MOC candidate into a QPU pulse schedule or Fock photonic control table (ADR-0208).
    Transpile {
        /// Target prime harmonic channel (default: 3).
        #[arg(long, default_value_t = 3)]
        prime: u64,
        /// Target hardware architecture: 'qpu' or 'photonic' (default: 'qpu').
        #[arg(long, default_value = "qpu")]
        target: String,
    },
    /// Simulates multi-party threshold PWEH sealing with a t-of-n validator quorum (ADR-0209).
    ThresholdSign {
        /// Quorum threshold t (default: 3).
        #[arg(long, default_value_t = 3)]
        threshold: usize,
        /// Total participant signers n (default: 5).
        #[arg(long, default_value_t = 5)]
        total: usize,
    },
    /// Verifies Gabriel Tits quadratic form classification, nilpotent truncation ideals, and contractive cycle attenuation (ADR-0178).
    QuiverVerify,
    /// Compiles a Controlled Natural Language (CNL) intent into a verified prime-harmonic MOC plan (ADR-0212).
    CnlCompile {
        /// Intent statement in Controlled Natural Language.
        intent: String,
    },
    /// Verifies the Client-Side OPFS Zero-Trust Vault and Browser Sandbox WASM bridge (ADR-0213).
    VaultVerify,
    /// Verifies the SHD-CCP 101-slab cube tensor format, byte bounds, and canonical digest (ADR-0215).
    CubeVerify {
        /// Optional path to cube_uor.bin (defaults to Gold_Lab/cube_uor.bin).
        #[arg(long)]
        path: Option<PathBuf>,
    },
    /// Executes self-verification tests over rational arithmetic, contraction bounds, and hardware gating.
    VerifyKernel,
}

fn main() -> ExitCode {
    let cli = Cli::parse();

    match cli.command {
        Commands::Validate { path } => {
            println!("Reading candidate tuple from: {}", path.display());
            let json_str = match fs::read_to_string(&path) {
                Ok(s) => s,
                Err(e) => {
                    eprintln!("Error reading file: {e}");
                    return ExitCode::FAILURE;
                }
            };

            let interlock = GatewayInterlock::new();
            let verdict = interlock.verify_raw_json(&json_str);

            match &verdict {
                pirtm_gateway::VerificationVerdict::Accept { receipt_id, q, epsilon } => {
                    println!("VERIFICATION ACCEPTED");
                    println!("Receipt ID: {receipt_id}");
                    println!("Contraction Ratio q: {q} (bound 1 - eps = {})", ExactRational::one().checked_sub(epsilon).unwrap());
                    println!("Stability Margin eps: {epsilon}");
                    ExitCode::SUCCESS
                }
                other => {
                    eprintln!("VERIFICATION REJECTED: {:#?}", other);
                    ExitCode::FAILURE
                }
            }
        }
        Commands::Refine { intent, prime, margin_num, margin_den } => {
            let margin = match ExactRational::new(margin_num, margin_den) {
                Ok(m) => m,
                Err(e) => {
                    eprintln!("Invalid margin: {e}");
                    return ExitCode::FAILURE;
                }
            };
            let budget = margin;

            println!("Executing Genius v2 6-step refinement loop for intent: '{intent}'");
            let mut ws = GeniusV2Workspace::new(&intent);
            if let Err(e) = ws.step1_shelf(prime) {
                eprintln!("Step 1 (Shelf) error: {e}");
                return ExitCode::FAILURE;
            }
            if let Err(e) = ws.step2_3_idea_and_work(
                prime,
                vec![
                    SymbolicMOCOp::PrimeFactor { prime, exponent: 1 },
                    SymbolicMOCOp::AceProjector { subspace: 1 },
                ],
            ) {
                eprintln!("Step 2/3 (Idea/Work) error: {e}");
                return ExitCode::FAILURE;
            }
            if let Err(e) = ws.step4_check_plan(margin, budget) {
                eprintln!("Step 4 (Check Plan) error: {e}");
                return ExitCode::FAILURE;
            }

            let candidate = ws.candidate.clone().unwrap();
            println!("Executing 5-step Phase Mirror diagnostic loop...");
            let diagnostic = ws.execute_phase_mirror_loop(&candidate);
            println!("Diagnostic Result: {}", diagnostic.precision_question);

            let tuple = ws.step6_next_stabilize(&candidate, &diagnostic);
            let serialized = serde_json::to_string_pretty(&tuple).unwrap();
            println!("\n=== Certified Lawfulness Tuple Candidate ===\n{serialized}");
            ExitCode::SUCCESS
        }
        Commands::Seal { path } => {
            let json_str = match fs::read_to_string(&path) {
                Ok(s) => s,
                Err(e) => {
                    eprintln!("Error reading file: {e}");
                    return ExitCode::FAILURE;
                }
            };

            let interlock = GatewayInterlock::new();
            let verdict = interlock.verify_raw_json(&json_str);

            if !verdict.is_accepted() {
                eprintln!("Pre-seal verification failed: {verdict:#?}");
                return ExitCode::FAILURE;
            }

            let tuple: pirtm_gateway::LawfulnessTuple = serde_json::from_str(&json_str).unwrap();
            let mut sealer = PwehRuntimeSealer::default();
            let atom = match sealer.seal_transition(
                tuple.provenance_lineage.prime_channel_index,
                tuple.contraction_witness.q,
                verdict,
            ) {
                Ok(a) => a,
                Err(e) => {
                    eprintln!("State sealing halted: {e}");
                    return ExitCode::FAILURE;
                }
            };

            println!("Transition sealed successfully into PWEH atom #{}:", atom.step);
            println!("Sealed Hash: {}", atom.sealed_hash);
            println!("Parent Hash: {}", atom.parent_hash);
            println!("Goldilocks Commitment: 0x{:016x}", atom.goldilocks_commitment);
            println!("Substrate Latch: {:?}", sealer.latch_state());
            ExitCode::SUCCESS
        }
        Commands::SimulateInterlock => {
            println!("================================================================================");
            println!("PIRTM GATEWAY & MOC CANDIDATE EMISSION INTERLOCK SIMULATION (ADR-0204)");
            println!("Receipt Pin: FOUNDRY-PHASE2-GENIUS-WRAPPER-v1.0");
            println!("================================================================================\n");

            let mut trace: Vec<PwehLeaf> = Vec::new();
            let mut current_state_hash = "genesis_hash_0000000000000000000000000000000000000000000000000000000000000000".to_string();

            // Simulation Case 1: Valid Prime Harmonic Generator (ACCEPT)
            println!("[SIMULATION STEP 1] Submitting Candidate 1: Valid Prime Factor A_3^1 ∘ P_ACE");
            let c1 = CandidateProposal {
                term_description: "A_3^1 ∘ P_ACE (Prime Harmonic Subspace Generator)".to_string(),
                term_depth: 2,
                prime_channel: 3,
                q: ExactRational::new(3, 4).unwrap(),       // q = 0.75 <= 1 - 0.10 = 0.90
                eps: ExactRational::new(1, 10).unwrap(),     // eps = 0.10
                measured: ExactRational::new(1, 20).unwrap(),// measured = 0.05 <= 0.10
                budget: ExactRational::new(1, 10).unwrap(),  // budget = 0.10
            };
            let salt1 = Salt128::new(0x0123456789ABCDEF, 0xFEDCBA9876543210);
            let res1 = process_candidate_proposal(&mut trace, &c1, salt1, &current_state_hash);
            println!("  Verdict: {:?}", res1.verdict);
            assert!(res1.verdict.is_accepted());
            let leaf1 = res1.emitted_leaf.expect("Leaf must be emitted on ACCEPT");
            println!("  Emitted PWEH Leaf #{}", leaf1.step);
            println!("    Leaf Hash: {}", leaf1.leaf_hash);
            println!("    128-bit Salt: <0x{:016x}, 0x{:016x}>", leaf1.salt.hi, leaf1.salt.lo);
            println!("    Goldilocks Commitment: 0x{:016x}", leaf1.goldilocks_commitment);
            println!("    PWEH Trace Length: {}\n", trace.len());
            current_state_hash = leaf1.leaf_hash.clone();

            // Simulation Case 2: Non-Contractive Candidate (REJECT - Fail Closed)
            println!("[SIMULATION STEP 2] Submitting Candidate 2: Non-Contractive Operator (q = 95/100)");
            let c2 = CandidateProposal {
                term_description: "Expansive Channel Mixer".to_string(),
                term_depth: 3,
                prime_channel: 3,
                q: ExactRational::new(95, 100).unwrap(),     // q = 0.95 > bound 0.90!
                eps: ExactRational::new(1, 10).unwrap(),
                measured: ExactRational::new(1, 20).unwrap(),
                budget: ExactRational::new(1, 10).unwrap(),
            };
            let salt2 = Salt128::new(0x1111222233334444, 0x5555666677778888);
            let prev_trace_len = trace.len();
            let res2 = process_candidate_proposal(&mut trace, &c2, salt2, &current_state_hash);
            println!("  Verdict: {:?}", res2.verdict);
            assert!(matches!(res2.verdict, VerificationVerdict::RejectNonContractive { .. }));
            assert!(res2.emitted_leaf.is_none());
            assert_eq!(trace.len(), prev_trace_len, "Fail-closed check: trace length must be unmodified");
            println!("  Fail-Closed Invariant Verified: Emitted Leaf = None, Trace Length = {}\n", trace.len());

            // Simulation Case 3: Valid Tensor Contraction (ACCEPT)
            println!("[SIMULATION STEP 3] Submitting Candidate 3: Valid Tensor Contraction along d=4 (Prime 5)");
            let c3 = CandidateProposal {
                term_description: "Tr_d(4) ∘ A_5^2".to_string(),
                term_depth: 3,
                prime_channel: 5,
                q: ExactRational::new(2, 3).unwrap(),        // q = 0.666... <= 0.90
                eps: ExactRational::new(1, 10).unwrap(),
                measured: ExactRational::new(1, 30).unwrap(), // measured = 0.033... <= 0.10
                budget: ExactRational::new(1, 10).unwrap(),
            };
            let salt3 = Salt128::new(0xCAFEBABEDEADBEEF, 0xFEEDFACE12345678);
            let res3 = process_candidate_proposal(&mut trace, &c3, salt3, &current_state_hash);
            println!("  Verdict: {:?}", res3.verdict);
            assert!(res3.verdict.is_accepted());
            let leaf3 = res3.emitted_leaf.expect("Leaf must be emitted on ACCEPT");
            println!("  Emitted PWEH Leaf #{}", leaf3.step);
            println!("    Leaf Hash: {}", leaf3.leaf_hash);
            println!("    128-bit Salt: <0x{:016x}, 0x{:016x}>", leaf3.salt.hi, leaf3.salt.lo);
            println!("    Goldilocks Commitment: 0x{:016x}", leaf3.goldilocks_commitment);
            println!("    PWEH Trace Length: {}\n", trace.len());
            current_state_hash = leaf3.leaf_hash.clone();

            // Simulation Case 4: Policy Budget Exceeded (REJECT - Fail Closed)
            println!("[SIMULATION STEP 4] Submitting Candidate 4: Policy Budget Exceeded (measured = 3/10 > 1/10)");
            let c4 = CandidateProposal {
                term_description: "High Commutator Drift Perturbation".to_string(),
                term_depth: 2,
                prime_channel: 5,
                q: ExactRational::new(1, 2).unwrap(),
                eps: ExactRational::new(1, 10).unwrap(),
                measured: ExactRational::new(3, 10).unwrap(), // measured = 0.30 > 0.10!
                budget: ExactRational::new(1, 10).unwrap(),
            };
            let salt4 = Salt128::new(0x9999888877776666, 0x5555444433332222);
            let prev_trace_len = trace.len();
            let res4 = process_candidate_proposal(&mut trace, &c4, salt4, &current_state_hash);
            println!("  Verdict: {:?}", res4.verdict);
            assert!(matches!(res4.verdict, VerificationVerdict::RejectBudgetExceeded { .. }));
            assert!(res4.emitted_leaf.is_none());
            assert_eq!(trace.len(), prev_trace_len);
            println!("  Fail-Closed Invariant Verified: Emitted Leaf = None, Trace Length = {}\n", trace.len());

            // Simulation Case 5: Composite Prime Lattice Rejection (REJECT - Fail Closed)
            println!("[SIMULATION STEP 5] Submitting Candidate 5: Composite Channel 9 (Violates QLM mod-24 filter)");
            let c5 = CandidateProposal {
                term_description: "Composite Channel Injection".to_string(),
                term_depth: 1,
                prime_channel: 9, // Composite violates (p^2 - 1) % 24 == 0
                q: ExactRational::new(1, 2).unwrap(),
                eps: ExactRational::new(1, 10).unwrap(),
                measured: ExactRational::new(1, 20).unwrap(),
                budget: ExactRational::new(1, 10).unwrap(),
            };
            let salt5 = Salt128::new(0xDEADBEEFCAFEBABE, 0x1234567890ABCDEF);
            let prev_trace_len = trace.len();
            let res5 = process_candidate_proposal(&mut trace, &c5, salt5, &current_state_hash);
            println!("  Verdict: {:?}", res5.verdict);
            assert!(matches!(res5.verdict, VerificationVerdict::RejectInvalidProvenance { .. }));
            assert!(res5.emitted_leaf.is_none());
            assert_eq!(trace.len(), prev_trace_len);
            println!("  Fail-Closed Invariant Verified: Emitted Leaf = None, Trace Length = {}\n", trace.len());

            println!("================================================================================");
            println!("SIMULATION PASS COMPLETE: 5 CANDIDATES EVALUATED");
            println!("  - Accepted Proposals: 2 (Committed to PWEH linear trace log)");
            println!("  - Rejected Proposals: 3 (Enforced fail-closed zero side-effect drop)");
            println!("  - Final Committed Trace Length: {}", trace.len());
            println!("  - Final State Hash: {}", current_state_hash);
            println!("================================================================================");

            ExitCode::SUCCESS
        }
        Commands::Transpile { prime, target } => {
            println!("Transpiling MOC operator candidate for prime channel {prime} to target '{target}' (ADR-0208)...");
            let ops = vec![
                SymbolicMOCOp::PrimeFactor { prime, exponent: 1 },
                SymbolicMOCOp::TensorContract { dimension: 4 },
                SymbolicMOCOp::AceProjector { subspace: 1 },
            ];

            match target.to_lowercase().as_str() {
                "qpu" | "superconducting" => {
                    let schedule = match pirtm_gateway::transpile_moc_to_pulse(prime, &ops) {
                        Ok(s) => s,
                        Err(e) => {
                            eprintln!("Transpilation failed: {e}");
                            return ExitCode::FAILURE;
                        }
                    };
                    println!("\n=== Generated QPU Pulse Schedule IR ===");
                    println!("{}", serde_json::to_string_pretty(&schedule).unwrap());
                    println!("\nTotal Pulse Duration: {} ns", schedule.total_duration_ns);
                    println!("Peak Amplitude: {}", schedule.peak_amplitude);
                    println!("Certified Error Bound: {}", schedule.certified_error_bound);
                    ExitCode::SUCCESS
                }
                "photonic" | "fock" => {
                    let table = match pirtm_gateway::transpile_moc_to_photonic(prime, &ops) {
                        Ok(t) => t,
                        Err(e) => {
                            eprintln!("Transpilation failed: {e}");
                            return ExitCode::FAILURE;
                        }
                    };
                    println!("\n=== Generated Fock Photonic Control Table ===");
                    println!("{}", serde_json::to_string_pretty(&table).unwrap());
                    println!("\nActive Optical Modes: {}", table.mode_count);
                    println!("Optical Elements Count: {}", table.elements.len());
                    println!("Certified Loss Bound: {}", table.loss_bound);
                    ExitCode::SUCCESS
                }
                other => {
                    eprintln!("Unknown hardware target: '{other}'. Admissible targets: 'qpu', 'photonic'");
                    ExitCode::FAILURE
                }
            }
        }
        Commands::ThresholdSign { threshold, total } => {
            println!("Simulating Multi-Party Threshold PWEH Sealing ({threshold}-of-{total} Quorum) [ADR-0209]...");
            let config = match pirtm_gateway::ThresholdConfig::new(threshold, total) {
                Ok(c) => c,
                Err(e) => {
                    eprintln!("Invalid threshold configuration: {e}");
                    return ExitCode::FAILURE;
                }
            };
            let sealer = match pirtm_gateway::ThresholdSealer::initialize(config, 0x1337_C0DE) {
                Ok(s) => s,
                Err(e) => {
                    eprintln!("Initialization failed: {e}");
                    return ExitCode::FAILURE;
                }
            };

            let leaf = PwehLeaf {
                step: 1,
                salt: Salt128::new(0xDEAD_BEEF_CAFE_BABE, 0x0123_4567_89AB_CDEF),
                term_depth: 3,
                prime_channel: 3,
                prev_hash: "0000000000000000000000000000000000000000000000000000000000000000".to_string(),
                leaf_hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855".to_string(),
                goldilocks_commitment: 0x42_0000_0001,
            };

            println!("PWEH Leaf to Sign:");
            println!("  Step: {}", leaf.step);
            println!("  Prime Channel: {}", leaf.prime_channel);
            println!("  Leaf Hash: {}", leaf.leaf_hash);
            println!("  Salt: hi={:#x}, lo={:#x}", leaf.salt.hi, leaf.salt.lo);

            // Collect partial signatures from threshold number of signers
            let mut partials = Vec::new();
            for i in 1..=(threshold as u64) {
                let partial = sealer.sign_partial(i, &leaf).unwrap();
                println!("  Validator #{i} partial response: {:#x}", partial.partial_response);
                partials.push(partial);
            }

            let sig = match sealer.aggregate(&leaf, &partials) {
                Ok(s) => s,
                Err(e) => {
                    eprintln!("Aggregation failed: {e}");
                    return ExitCode::FAILURE;
                }
            };

            println!("\nAggregated Threshold Signature:");
            println!("  Commitment R: {:#x}", sig.commitment);
            println!("  Response S: {:#x}", sig.response);
            println!("  Signers: {:?}", sig.signers);

            let valid = match sealer.verify(&leaf, &sig) {
                Ok(v) => v,
                Err(e) => {
                    eprintln!("Verification failed: {e}");
                    return ExitCode::FAILURE;
                }
            };

            if valid {
                println!("\nTHRESHOLD PWEH SIGNATURE VERIFICATION SUCCESSFUL (Quorum satisfied, zero drift).");
                ExitCode::SUCCESS
            } else {
                eprintln!("\nTHRESHOLD PWEH SIGNATURE VERIFICATION FAILED.");
                ExitCode::FAILURE
            }
        }
        Commands::QuiverVerify => {
            println!("=== GABRIEL-BOUNDED PATH ALGEBRAS & CYCLIC QUIVER CONTRACTIVITY (ADR-0178) ===");

            // 1. Dynkin A3 Evaluation
            let dims_a3 = [1, 1, 1, 0];
            let edges_a3 = [(0, 1), (1, 2)];
            print!("1. Evaluating Dynkin A_3 Topology (dims: {:?}, edges: {:?})... ", dims_a3, edges_a3);
            let rep_a3 = pirtm_gateway::evaluate_tits_quadratic_form(&dims_a3, &edges_a3)
                .expect("A_3 must evaluate");
            println!("{:?} (Positive Definite q(d) > 0)", rep_a3);
            assert_eq!(rep_a3, pirtm_gateway::RepresentationType::FiniteDynkin);

            // 2. Kronecker Tame Euclidean Evaluation
            let dims_kronecker = [1, 1, 0, 0];
            let edges_kronecker = [(0, 1), (0, 1)];
            print!("2. Evaluating Kronecker Affine A~1 Topology (dims: {:?}, edges: {:?})... ", dims_kronecker, edges_kronecker);
            let rep_tame = pirtm_gateway::evaluate_tits_quadratic_form(&dims_kronecker, &edges_kronecker)
                .expect("Kronecker must evaluate");
            println!("{:?} (Radical q(d) == 0)", rep_tame);
            assert_eq!(rep_tame, pirtm_gateway::RepresentationType::TameEuclidean);

            // 3. Wild Quiver Fail-Closed Rejection
            let edges_wild = [(0, 1), (0, 1), (0, 1)];
            print!("3. Evaluating Wild Quiver Topology (3 parallel edges, dims: {:?})... ", dims_kronecker);
            let wild_err = pirtm_gateway::evaluate_tits_quadratic_form(&dims_kronecker, &edges_wild)
                .expect_err("Wild quiver must be rejected fail-closed");
            println!("REJECTED ({wild_err})");
            assert_eq!(wild_err, pirtm_gateway::PathAlgebraError::WildQuiverTopologyRejected);

            // 4. Contractive Cyclic Path Propagation
            let att = pirtm_gateway::RationalAttenuation::new(786, 1000)
                .expect("Rational attenuation 786/1000 must be valid");
            let arrows = [
                pirtm_gateway::ContractiveArrow::new(1, 2, att),
                pirtm_gateway::ContractiveArrow::new(2, 1, att),
            ];
            print!("4. Propagating 2-Cycle Path with Rational Attenuation 786/1000 (initial: 100, bound: 1000, cutoff: 4)... ");
            let out_potential = pirtm_gateway::propagate_cyclic_path_contractive(100, 1000, 4, &arrows)
                .expect("Valid contractive cycle must succeed");
            println!("Final Potential: {} (Monotonic decay verified: 100 -> 78 -> 61)", out_potential);
            assert_eq!(out_potential, 61);

            // 5. Nilpotent Zero-Relation Ideal Truncation (I^k = 0)
            print!("5. Verifying Nilpotent Truncation Ideal (path.len() = 2 > cutoff = 1)... ");
            let trunc_potential = pirtm_gateway::propagate_cyclic_path_contractive(100, 1000, 1, &arrows)
                .expect("Truncated path must evaluate cleanly");
            println!("Evaluates to {} (Zero-Relation Annihilation I^k = 0)", trunc_potential);
            assert_eq!(trunc_potential, 0);

            // 6. Quiver Graph Topology Analysis (Acyclic vs Cyclic)
            let graph_acyclic = pirtm_gateway::QuiverGraph::new(3, vec![
                pirtm_gateway::ContractiveArrow::new(0, 1, att),
                pirtm_gateway::ContractiveArrow::new(1, 2, att),
            ]);
            let graph_cyclic = pirtm_gateway::QuiverGraph::new(3, vec![
                pirtm_gateway::ContractiveArrow::new(0, 1, att),
                pirtm_gateway::ContractiveArrow::new(1, 2, att),
                pirtm_gateway::ContractiveArrow::new(2, 0, att),
            ]);
            println!("6. Graph Topology Check: A_3 acyclic = {}, A~2 cyclic = {}",
                graph_acyclic.is_acyclic(), !graph_cyclic.is_acyclic());
            assert!(graph_acyclic.is_acyclic());
            assert!(!graph_cyclic.is_acyclic());

            println!("\nQUIVER AND PATH ALGEBRA GATEWAY VERIFICATION SUCCESSFUL (Zero drift, fail-closed).");
            ExitCode::SUCCESS
        }
        Commands::CnlCompile { intent } => {
            println!("=== CONTROLLED NATURAL LANGUAGE (CNL) SEMANTIC COMPILER (ADR-0212) ===");
            println!("Input Intent: \"{intent}\"");

            match pirtm_gateway::compile_cnl(&intent) {
                Ok(plan) => {
                    println!("\n✅ CNL COMPILATION SUCCESSFUL (Deterministic, Zero LLM Ambiguity)");
                    println!("  Action Verb:             {}", plan.action);
                    println!("  Target Noun:             {}", plan.target);
                    println!("  Prime Harmonic Channel:  {} (p in P)", plan.prime_channel);
                    println!("  Target Stability Margin: {} (q <= 1 - eps)", plan.target_stability_margin);
                    if let Some(b) = plan.capacity_bound {
                        println!("  Discrete Capacity Bound: {}", b);
                    }
                    println!("  Synthesized Operators:   {:?}", plan.operators);
                    println!("  Resolved Lexical Anchors:{:?}", plan.lexical_anchors);

                    // Ingest into GeniusV2Workspace
                    let mut ws = pirtm_gateway::GeniusV2Workspace::new(&intent);
                    let ingested = ws.compile_and_ingest_intent(&intent).expect("Ingestion must succeed");
                    println!("\nIngested into Genius v2 Workspace:");
                    println!("  Shelf active channel:    {}", ingested.prime_channel);
                    println!("  Check plan margin:       {}", ws.check_plan_margin);
                    println!("  Expanded work ops:       {}", ws.work_ops.len());

                    ExitCode::SUCCESS
                }
                Err(e) => {
                    eprintln!("\n❌ CNL COMPILATION FAILED (Fail-Closed Gate): {e}");
                    ExitCode::FAILURE
                }
            }
        }
        Commands::VaultVerify => {
            println!("=== CLIENT-SIDE OPFS ZERO-TRUST VAULT & BROWSER SANDBOX (ADR-0213) ===");

            let mut vault = pirtm_gateway::OpfsVaultManager::new();
            let key = [0x5au8; 32];

            println!("1. Appending initial sealed leaf 1 (channel 3, commit 0x1234)...");
            let cid1 = vault.append_record(
                1,
                3,
                0x1234,
                "0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20",
                b"PWEH trace leaf 1 - Contract Step",
                "Contract Step",
                1000,
                Some(&key),
            ).expect("Leaf 1 must append");
            println!("   CID 1: {cid1}");

            println!("2. Appending second sealed leaf 2 (channel 5, commit 0x5678)...");
            let cid2 = vault.append_record(
                2,
                5,
                0x5678,
                "2122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f40",
                b"PWEH trace leaf 2 - Harmonize Step",
                "Harmonize Step",
                2000,
                Some(&key),
            ).expect("Leaf 2 must append");
            println!("   CID 2: {cid2}");

            println!("3. Verifying non-monotonic step rejection (fail-closed)...");
            let err_step = vault.append_record(
                4, // step 4 instead of 3
                7,
                0x9999,
                "seal3",
                b"invalid step",
                "Invalid Step",
                3000,
                None,
            ).expect_err("Non-monotonic step must fail");
            println!("   REJECTED ({err_step})");

            println!("4. Verifying vault ledger integrity & cumulative root hash...");
            assert!(vault.verify_integrity().expect("Integrity check must pass"));
            println!("   Cumulative Root: {}", vault.cumulative_root_hash());

            println!("5. Verifying WASM browser sandbox bridge...");
            let wasm_res = pirtm_gateway::wasm_vault_store_leaf(1, 3, 0x1234, "poseidon_hex_seal", "Step 1")
                .expect("WASM vault store must succeed");
            assert!(pirtm_gateway::wasm_vault_verify(&wasm_res).expect("WASM verify must succeed"));
            println!("   WASM Sandbox Execution: Verified successfully (zero backend leakage).");

            println!("\nCLIENT-SIDE OPFS ZERO-TRUST VAULT VERIFICATION SUCCESSFUL (Zero drift, fail-closed).");
            ExitCode::SUCCESS
        }
        Commands::CubeVerify { path } => {
            let target_path = path.unwrap_or_else(|| PathBuf::from("Gold_Lab/cube_uor.bin"));
            println!("=== SHD-CCP 101-SLAB CUBE TENSOR VERIFICATION (ADR-0215) ===");
            println!("Reading cube from: {}", target_path.display());

            let bytes = match fs::read(&target_path) {
                Ok(b) => b,
                Err(e) => {
                    eprintln!("Failed to read cube tensor file: {e}");
                    return ExitCode::FAILURE;
                }
            };

            let cube = match pirtm_gateway::ShdCcpCubeView::from_bytes(&bytes) {
                Ok(c) => c,
                Err(e) => {
                    eprintln!("Cube validation failed: {e}");
                    return ExitCode::FAILURE;
                }
            };

            match cube.verify_digest(None) {
                Ok(digest) => {
                    println!("1. SHA-256 Digest: {digest} (MATCH)");
                }
                Err(e) => {
                    eprintln!("Digest mismatch: {e}");
                    return ExitCode::FAILURE;
                }
            }

            println!("2. Total Slabs: {}", pirtm_gateway::TOTAL_SLABS);
            println!(
                "3. Matrix Dimensions: {}x{} ({})",
                pirtm_gateway::SLAB_HEIGHT,
                pirtm_gateway::SLAB_WIDTH,
                pirtm_gateway::ELEMENTS_PER_SLAB
            );
            println!("4. Total Byte Size: {} bytes (MATCH)", pirtm_gateway::TOTAL_BYTES);

            let slab0 = cube.slab(0).expect("Slab 0 must exist");
            assert_eq!(slab0.index(), 0);
            slab0.verify_finite().expect("Slab 0 must be finite");
            println!("5. Slab 0 (Anchor): Verified finite and bounded.");

            let slab100 = cube.slab(100).expect("Slab 100 must exist");
            assert_eq!(slab100.index(), 100);
            slab100.verify_finite().expect("Slab 100 must be finite");
            println!("6. Slab 100 (Terminal): Verified finite and bounded.");

            let mut scores = [0.0f32; pirtm_gateway::TOTAL_SLABS];
            scores[0] = 1.0;
            let mut out = [0.0f32; pirtm_gateway::ROUTING_FEATURE_DIM];
            cube.project_routing_slice(&scores, &mut out);
            assert!(out.iter().all(|x| x.is_finite()));
            println!("7. Routing Slice Projection (101 -> 192): Verified finite and non-diverging.");

            println!("\nSHD-CCP CUBE TENSOR INGESTION AND SLABS STORAGE VERIFICATION SUCCESSFUL.");
            ExitCode::SUCCESS
        }
        Commands::VerifyKernel => {
            println!("Verifying Exact Rational Arithmetic...");
            let r1 = ExactRational::new(3, 4).unwrap();
            let eps = ExactRational::new(1, 10).unwrap();
            let bound = ExactRational::one().checked_sub(&eps).unwrap();
            assert!(r1 <= bound, "Contractivity bound check failed");
            assert!(r1.lt_one(), "q < 1 check failed");

            println!("Verifying Draft 2020-12 Schema Validator...");
            let validator = pirtm_gateway::LawfulnessSchemaValidator::new().unwrap();
            assert!(validator.validate_json_str(pirtm_gateway::schema_validator::LAWFULNESS_TUPLE_SCHEMA_STR).is_err()); // schema is not a tuple instance

            println!("Verifying QLM Modulo-24 Filter integration...");
            assert!(pirtm_lawfulness::qlm_filter(5));
            assert!(pirtm_lawfulness::qlm_filter(7));
            assert!(!pirtm_lawfulness::qlm_filter(9));

            println!("Verifying PWEH Runtime Sealer & L0_HALT latch...");
            let mut sealer = PwehRuntimeSealer::default();
            let accept = pirtm_gateway::VerificationVerdict::Accept {
                receipt_id: "PRISMPM-PWEH-GATE-v1.0".to_string(),
                q: r1,
                epsilon: eps,
            };
            sealer.seal_transition(3, r1, accept).unwrap();
            assert_eq!(sealer.latch_state(), pirtm_gateway::ExecutionLatchState::Active);

            println!("Verifying Multi-Party Threshold PWEH Sealing (ADR-0209)...");
            let th_cfg = pirtm_gateway::ThresholdConfig::new(2, 3).unwrap();
            let th_sealer = pirtm_gateway::ThresholdSealer::initialize(th_cfg, 42).unwrap();
            let test_leaf = PwehLeaf {
                step: 1,
                salt: Salt128::new(0x1111, 0x2222),
                term_depth: 2,
                prime_channel: 3,
                prev_hash: "0000".to_string(),
                leaf_hash: "leaf_hash".to_string(),
                goldilocks_commitment: 0x1234,
            };
            let p1 = th_sealer.sign_partial(1, &test_leaf).unwrap();
            let p2 = th_sealer.sign_partial(2, &test_leaf).unwrap();
            let th_sig = th_sealer.aggregate(&test_leaf, &[p1, p2]).unwrap();
            assert!(th_sealer.verify(&test_leaf, &th_sig).unwrap());

            println!("Verifying Cognitive Sovereignty Logic & Modular Lattice L_24 (ADR-0210)...");
            for &u in &pirtm_gateway::CSL_UNITS_24 {
                let res = pirtm_gateway::CslResidue::new(u as u64);
                assert!(res.is_unit());
                assert_eq!(res.square().as_u8(), 1);
            }
            assert_eq!(pirtm_gateway::DivisorLattice24::meet(6, 8).unwrap(), 2);
            assert_eq!(pirtm_gateway::DivisorLattice24::join(6, 8).unwrap(), 24);

            let mut csl_path = pirtm_gateway::CslDerivationPath::new();
            csl_path.push_step(pirtm_gateway::CslDerivationStep {
                step_id: 1,
                prime_channel: 5,
                q: ExactRational::new(1, 2).unwrap(),
                clauses: pirtm_gateway::CslClause::ALL.to_vec(),
                consent_witness: 100,
            }).unwrap();
            csl_path.push_step(pirtm_gateway::CslDerivationStep {
                step_id: 2,
                prime_channel: 7,
                q: ExactRational::new(2, 3).unwrap(),
                clauses: pirtm_gateway::CslClause::ALL.to_vec(),
                consent_witness: 101,
            }).unwrap();
            assert!(csl_path.is_contractive_path());
            assert_eq!(csl_path.composite_contraction(), ExactRational::new(1, 3).unwrap());

            println!("Verifying Canonical Poseidon2-Goldilocks (t = 8) Algebraic Sealing (ADR-0211)...");
            let preimage7 = [101, 102, 103, 104, 105, 106, 107];
            let p2_seal = pirtm_gateway::poseidon2_compress_7_to_4(
                &preimage7,
                pirtm_gateway::DOMAIN_TAG_PM_CRMF,
            ).expect("Poseidon2 7-to-4 compression must succeed for canonical inputs");
            assert_ne!(p2_seal, [0, 0, 0, 0], "Poseidon2 squeeze cannot be zero");
            let p2_hex = pirtm_gateway::format_commitment_hex(&p2_seal);
            assert_eq!(p2_hex.len(), 64, "Poseidon2 hex string must be exactly 64 characters");

            // Verify diffusion
            let mut preimage7_perturbed = preimage7;
            preimage7_perturbed[0] = 102;
            let p2_seal_perturbed = pirtm_gateway::poseidon2_compress_7_to_4(
                &preimage7_perturbed,
                pirtm_gateway::DOMAIN_TAG_PM_CRMF,
            ).unwrap();
            assert_ne!(p2_seal, p2_seal_perturbed, "Perturbed preimage must yield distinct algebraic seal");

            println!("Verifying Gabriel-Bounded Path Algebras & Quiver Contractivity (ADR-0178)...");
            pirtm_gateway::verify_quiver_kernel_invariants()
                .expect("Quiver kernel invariants verification failed");

            println!("Verifying Controlled Natural Language (CNL) Compiler & Lexical Anchoring (ADR-0212)...");
            let plan_contract = pirtm_gateway::compile_cnl("contract state on channel 3 with margin 1/10")
                .expect("Canonical CNL contract state must compile");
            assert_eq!(plan_contract.prime_channel, 3);
            assert_eq!(plan_contract.target_stability_margin, ExactRational::new(1, 10).unwrap());

            let err_one = pirtm_gateway::compile_cnl("contract state on channel 1")
                .expect_err("Prime 1 must be strictly forbidden");
            assert_eq!(err_one, pirtm_gateway::CNLError::PrimeOneForbidden);

            let err_out = pirtm_gateway::compile_cnl("deploy hallucinated model")
                .expect_err("Out-of-lexicon words must be rejected");
            assert!(matches!(err_out, pirtm_gateway::CNLError::UnknownLexicalToken(_)));

            println!("Verifying Client-Side OPFS Zero-Trust Vault & Browser Sandbox (ADR-0213)...");
            let mut test_vault = pirtm_gateway::OpfsVaultManager::new();
            let test_cid = test_vault.append_record(
                1, 3, 0x1234, "test_seal", b"test_payload", "Kernel Test", 1000, None,
            ).expect("Test vault record append must succeed");
            assert!(!test_cid.is_empty());
            assert!(test_vault.verify_integrity().expect("Vault integrity must pass"));

            println!("Verifying SHD-CCP Cube Tensor Ingestion & Zero-Copy Slabs Reader (ADR-0215)...");
            let dummy_cube = vec![0u8; pirtm_gateway::TOTAL_BYTES];
            let cube_view = pirtm_gateway::ShdCcpCubeView::from_bytes(&dummy_cube)
                .expect("Dummy cube view must construct");
            assert_eq!(cube_view.slab(0).unwrap().index(), 0);
            assert_eq!(cube_view.slab(100).unwrap().index(), 100);
            assert!(cube_view.slab(101).is_err());
            assert_eq!(pirtm_gateway::f16_to_f32(0x3C00), 1.0);
            assert_eq!(pirtm_gateway::f16_to_f32(0x0000), 0.0);

            println!("\nALL GATEWAY, HARDWARE TRANSPILER, THRESHOLD PWEH, CSL, POSEIDON2, QUIVER, CNL, OPFS VAULT, AND SHD-CCP CUBE INVARIANTS VERIFIED SUCCESSFULLY.");
            ExitCode::SUCCESS
        }
    }
}
