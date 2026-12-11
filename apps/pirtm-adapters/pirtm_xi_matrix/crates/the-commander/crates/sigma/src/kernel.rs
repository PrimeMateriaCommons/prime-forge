use anyhow::{anyhow, Result};
use crate::workflow::{Workflow, WorkflowRunner};
use crate::transition::{State, TransitionRecord};
use multiplicity_common::GitLedger;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::Mutex;
use adr_verifier::{
    verify_slope_ub_contraction, verify_continuous_discrete_error_bound,
    compute_gram_matrix, compute_gram_spectral_gap_certified,
    verify_discrete_margin_guard,
    SpectralState, LIPSCHITZ_MODULUS,
    PhaseMirrorRegistry, KernelBoundaryConfig,
};

pub struct SigmaKernel {
    pub ledger: Arc<GitLedger>,
    pub current_state: Arc<Mutex<State>>,
    pub boundary_config: Option<KernelBoundaryConfig>,
    pub registry_path: Option<PathBuf>,
}

impl SigmaKernel {
    pub fn new(ledger: GitLedger) -> Self {
        let root_candidate = ledger.repo_path.join("state/adr_plan_registry.json");
        let registry_path = if root_candidate.exists() {
            Some(root_candidate)
        } else {
            let pirtm = ledger.repo_path.join("packages/PIRTM/state/adr_plan_registry.json");
            if pirtm.exists() {
                Some(pirtm)
            } else {
                None
            }
        };
        Self {
            ledger: Arc::new(ledger),
            current_state: Arc::new(Mutex::new(State::default())),
            boundary_config: Some(KernelBoundaryConfig::default()),
            registry_path,
        }
    }

    pub fn with_boundary(
        ledger: GitLedger,
        boundary_config: Option<KernelBoundaryConfig>,
        registry_path: Option<PathBuf>,
    ) -> Self {
        Self {
            ledger: Arc::new(ledger),
            current_state: Arc::new(Mutex::new(State::default())),
            boundary_config,
            registry_path,
        }
    }

    pub async fn execute_workflow(&self, workflow: Workflow) -> Result<TransitionRecord> {
        tracing::info!("Executing workflow: {}", workflow.name);
        
        let mut state = self.current_state.lock().await;
        let record = workflow.run(&mut state).await?;
        
        // -----------------------------------------------------------------------
        // Gate 1: SigmaKernel SlopeUB Contraction & Spectral Invariant Validation
        // ADR-062 / Foundations/PhaseMirror/SigmaKernel.lean
        // -----------------------------------------------------------------------
        let spectral_obj = state.data.get("spectral").or_else(|| state.data.get("spectral_state"));
        let alpha = state.data.get("alpha")
            .or_else(|| spectral_obj.and_then(|s| s.get("alpha")))
            .and_then(|v| v.as_u64())
            .unwrap_or(500);
        let lf = state.data.get("lf")
            .or_else(|| state.data.get("l_f"))
            .or_else(|| spectral_obj.and_then(|s| s.get("lf").or_else(|| s.get("l_f"))))
            .and_then(|v| v.as_u64())
            .unwrap_or(800);
        let drift = state.data.get("drift")
            .or_else(|| spectral_obj.and_then(|s| s.get("drift")))
            .and_then(|v| v.as_u64())
            .unwrap_or(0);
        let tau_r = state.data.get("tau_r")
            .or_else(|| spectral_obj.and_then(|s| s.get("tau_r")))
            .and_then(|v| v.as_u64())
            .unwrap_or(100);

        let test_distances = [1u64, 10, 100, 1000];
        let l_sigma = match verify_slope_ub_contraction(
            LIPSCHITZ_MODULUS,
            alpha,
            lf,
            &test_distances,
        ) {
            Ok(bound) => bound,
            Err(err) => {
                tracing::error!(
                    "SigmaKernel transition rejected: SlopeUB contraction failure for workflow '{}': {}",
                    workflow.name,
                    err
                );
                return Err(anyhow!("SigmaKernel SlopeUB violation: {}", err));
            }
        };

        let alpha_f64 = alpha as f64 / LIPSCHITZ_MODULUS as f64;
        let lf_f64 = lf as f64 / LIPSCHITZ_MODULUS as f64;
        if let Err(err) = verify_continuous_discrete_error_bound(alpha_f64, lf_f64) {
            tracing::error!(
                "SigmaKernel transition rejected: continuous-discrete bound violation for workflow '{}': {}",
                workflow.name,
                err
            );
            return Err(anyhow!("SigmaKernel continuous-discrete bound violation: {}", err));
        }

        // Extract or compute spectral support parameters and condition number kappa
        // Support Cardinality Invariant:
        // Check if prior transition recorded support cardinality N in SpectralState
        let prior_spectral = state.data.get("spectral_state").or_else(|| state.data.get("spectral"));
        let prior_n = prior_spectral.and_then(|s| s.get("support_size_n")).and_then(|v| v.as_u64());
        let prior_kappa = prior_spectral.and_then(|s| s.get("kappa")).and_then(|v| v.as_f64())
            .or_else(|| state.data.get("kappa").and_then(|v| v.as_f64()))
            .or_else(|| spectral_obj.and_then(|s| s.get("kappa")).and_then(|v| v.as_f64()))
            .unwrap_or(1.0);

        let default_primes = vec![2u64, 3, 5, 7, 11];

        // Check if support vectors are provided in state
        let (support_size, kappa, res_min, res_cert_valid, gap_delta, conv_ratio, gap_valid, maybe_cert) = if let Some(vectors_val) = state.data.get("support_vectors")
            .or_else(|| state.data.get("nu_vectors"))
            .or_else(|| spectral_obj.and_then(|s| s.get("support_vectors").or_else(|| s.get("nu_vectors"))))
        {
            let mut vectors: Vec<Vec<f64>> = Vec::new();
            if let Some(arr) = vectors_val.as_array() {
                for item in arr {
                    if let Some(v_arr) = item.as_array() {
                        let v: Vec<f64> = v_arr.iter().filter_map(|x| x.as_f64()).collect();
                        if !v.is_empty() {
                            vectors.push(v);
                        }
                    }
                }
            }

            if !vectors.is_empty() {
                let n = vectors[0].len();
                let primes: Vec<u64> = (0..n).map(|i| default_primes.get(i).copied().unwrap_or(2 + 2 * i as u64)).collect();
                let gram = match compute_gram_matrix(&vectors, &primes) {
                    Ok(g) => g,
                    Err(err) => {
                        tracing::error!("SigmaKernel transition rejected: Gram matrix error: {}", err);
                        return Err(anyhow!("SigmaKernel Gram matrix computation failure: {}", err));
                    }
                };

                let eps_min = state.data.get("epsilon_min")
                    .or_else(|| spectral_obj.and_then(|s| s.get("epsilon_min")))
                    .and_then(|v| v.as_f64());

                let (_lambda_min, _lambda_max, k, cert) = match compute_gram_spectral_gap_certified(
                    &gram,
                    Some(n),
                    Some(prior_kappa),
                    eps_min,
                ) {
                    Ok(res) => res,
                    Err(err) => {
                        tracing::error!("SigmaKernel transition rejected: Gram spectral gap error: {}", err);
                        return Err(anyhow!("SigmaKernel Gram spectral gap violation: {}", err));
                    }
                };
                (n as u64, k, cert.residual, cert.is_valid(), cert.spectral_gap_delta, cert.convergence_ratio, cert.gap_cert_valid, Some(cert))
            } else {
                let current_n = state.data.get("support_size_n")
                    .or_else(|| state.data.get("n"))
                    .or_else(|| spectral_obj.and_then(|s| s.get("support_size_n").or_else(|| s.get("n"))))
                    .and_then(|v| v.as_u64())
                    .or(prior_n)
                    .unwrap_or(5);
                let k = state.data.get("kappa")
                    .or_else(|| spectral_obj.and_then(|s| s.get("kappa")))
                    .and_then(|v| v.as_f64())
                    .unwrap_or(1.0);
                (current_n, k, 0.0, true, 1.0, 0.0, true, None)
            }
        } else {
            let current_n = state.data.get("support_size_n")
                .or_else(|| state.data.get("n"))
                .or_else(|| spectral_obj.and_then(|s| s.get("support_size_n").or_else(|| s.get("n"))))
                .and_then(|v| v.as_u64())
                .or(prior_n)
                .unwrap_or(5);
            let k = state.data.get("kappa")
                .or_else(|| spectral_obj.and_then(|s| s.get("kappa")))
                .and_then(|v| v.as_f64())
                .unwrap_or(1.0);
            (current_n, k, 0.0, true, 1.0, 0.0, true, None)
        };

        // Enforce support cardinality parity across sequential transitions:
        // If prior transition recorded support size N, require next transition to recompute against that recorded value
        if let Some(recorded_n) = prior_n {
            if recorded_n > 0 && support_size != recorded_n {
                let msg = format!(
                    "SigmaKernel support cardinality mismatch: prior recorded N={}, current transition recomputed N={}",
                    recorded_n, support_size
                );
                tracing::error!("{}", msg);
                return Err(anyhow!("{}", msg));
            }
        }

        // Gate: Discrete Margin Guard
        // Rejects transition if discrete margin <= 1000 * gamma_N * kappa
        if let Err(err) = verify_discrete_margin_guard(
            LIPSCHITZ_MODULUS,
            alpha,
            lf,
            support_size as usize,
            kappa,
        ) {
            tracing::error!(
                "SigmaKernel transition rejected: discrete margin guard failure for workflow '{}': {}",
                workflow.name,
                err
            );
            return Err(anyhow!("SigmaKernel discrete margin guard violation: {}", err));
        }

        let spectral_state = SpectralState::with_certified_gap(
            l_sigma,
            drift,
            tau_r,
            support_size,
            kappa,
            res_min,
            res_cert_valid,
            gap_delta,
            conv_ratio,
            gap_valid,
        );
        if !spectral_state.is_invariant_satisfied() {
            let msg = format!(
                "Spectral invariant violated: effective_lipschitz={}, drift={}, tau_r={}, support_size={}, kappa={}, residual={:.4e}, res_valid={}, delta={:.4e}, q={:.4e}, gap_valid={}, hash={}",
                l_sigma, drift, tau_r, support_size, kappa, res_min, res_cert_valid, gap_delta, conv_ratio, gap_valid, spectral_state.state_hash_hex()
            );
            tracing::error!(
                "SigmaKernel transition rejected for workflow '{}': {}",
                workflow.name,
                msg
            );
            return Err(anyhow!("SigmaKernel spectral invariant violation: {}", msg));
        }

        // Persist spectral state (including verified support cardinality N, gap delta, and cryptographic hash) in state
        state.data["spectral_state"] = serde_json::to_value(&spectral_state)?;
        state.data["spectral_gap_delta"] = serde_json::json!(gap_delta);
        state.data["convergence_ratio"] = serde_json::json!(conv_ratio);
        state.data["spectral_state_hash"] = serde_json::json!(spectral_state.state_hash_hex());
        if let Some(cert) = maybe_cert {
            state.data["power_iteration_certificate"] = serde_json::to_value(&cert)?;
        }

        // -----------------------------------------------------------------------
        // Gate 2: ADR Boundary Guard Evaluation
        // ADR-0026 / ADR-PML-001 / crates/adr-verifier
        // -----------------------------------------------------------------------
        let skip_boundary = state.data.get("skip_boundary_check")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);

        if !skip_boundary {
            if let Some(ref config) = self.boundary_config {
                let registry_json_str = if let Some(reg_val) = state.data.get("adr_registry").or_else(|| state.data.get("boundary_registry")) {
                    if let Some(s) = reg_val.as_str() {
                        Some(s.to_string())
                    } else {
                        Some(reg_val.to_string())
                    }
                } else if let Some(ref p) = self.registry_path {
                    if p.exists() {
                        Some(std::fs::read_to_string(p)?)
                    } else {
                        None
                    }
                } else {
                    let candidate = self.ledger.repo_path.join("state/adr_plan_registry.json");
                    if candidate.exists() {
                        Some(std::fs::read_to_string(candidate)?)
                    } else {
                        let fallback = self.ledger.repo_path.join("packages/PIRTM/state/adr_plan_registry.json");
                        if fallback.exists() {
                            Some(std::fs::read_to_string(fallback)?)
                        } else {
                            None
                        }
                    }
                };

                if let Some(ref json_str) = registry_json_str {
                    let registry = PhaseMirrorRegistry::from_json_str(json_str)
                        .map_err(|e| anyhow!("SigmaKernel failed to parse ADR plan registry: {}", e))?;
                    if let Err(violation) = registry.verify_boundary(config) {
                        tracing::error!(
                            "SigmaKernel transition rejected: ADR boundary violation for workflow '{}': {}",
                            workflow.name,
                            violation
                        );
                        return Err(anyhow!("SigmaKernel ADR boundary violation: {}", violation));
                    }
                }
            }
        }

        // -----------------------------------------------------------------------
        // Record transition in ledger ONLY after all gates pass
        // -----------------------------------------------------------------------
        self.ledger.commit_proposal(
            &format!("sig-{}", record.id),
            serde_json::to_value(&record)?,
            &format!("Sigma transition: {}", workflow.name)
        )?;
        
        Ok(record)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::process::Command;

    fn setup_test_repo() -> (tempfile::TempDir, GitLedger) {
        let dir = tempfile::tempdir().unwrap();
        let repo_path = dir.path();
        Command::new("git")
            .args(&["init"])
            .current_dir(repo_path)
            .output()
            .unwrap();
        Command::new("git")
            .args(&["config", "user.name", "TestUser"])
            .current_dir(repo_path)
            .output()
            .unwrap();
        Command::new("git")
            .args(&["config", "user.email", "test@example.com"])
            .current_dir(repo_path)
            .output()
            .unwrap();
        let dummy = repo_path.join("README.md");
        std::fs::write(&dummy, "# Test").unwrap();
        Command::new("git")
            .args(&["add", "."])
            .current_dir(repo_path)
            .output()
            .unwrap();
        Command::new("git")
            .args(&["commit", "-m", "Initial"])
            .current_dir(repo_path)
            .output()
            .unwrap();
        let ledger = GitLedger::new(repo_path);
        (dir, ledger)
    }

    fn sample_workflow(name: &str) -> Workflow {
        Workflow {
            name: name.to_string(),
            tasks: vec![],
            trust: None,
            consensus_proof: None,
            threshold_met: None,
        }
    }

    #[tokio::test]
    async fn test_execute_workflow_contractive_success() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        let workflow = sample_workflow("contractive-success");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_ok(), "Expected success, got: {:?}", res);

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 2, "Transition must be committed to ledger");
    }

    #[tokio::test]
    async fn test_execute_workflow_rejects_slope_ub_violation() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 1200, // alpha > M=1000 violates ACE condition
                "lf": 800
            });
        }

        let workflow = sample_workflow("slope-ub-fail");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_err());
        let err = res.err().unwrap().to_string();
        assert!(err.contains("SigmaKernel SlopeUB violation"), "Expected SlopeUB error, got: {}", err);

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 1, "Zero promotions on SlopeUB failure");
    }

    #[tokio::test]
    async fn test_execute_workflow_rejects_spectral_drift_violation() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 500,
                "lf": 800,
                "drift": 200,
                "tau_r": 100 // drift > tau_r violates spectral invariant
            });
        }

        let workflow = sample_workflow("spectral-fail");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_err());
        let err = res.err().unwrap().to_string();
        assert!(err.contains("SigmaKernel spectral invariant violation"), "Expected spectral error, got: {}", err);

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 1, "Zero promotions on spectral failure");
    }

    #[tokio::test]
    async fn test_execute_workflow_rejects_boundary_violation() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, Some(KernelBoundaryConfig::default()), None);

        let dirty_registry = json!({
            "generated_utc": "2026-10-15T00:00:00Z",
            "version": "2.0",
            "lean": {
                "decls": 100,
                "sorry_total": 5,
                "sorry_manifested": false, // unmanifested sorry violation
                "axioms_total": 0,
                "axioms_postulates": 0,
                "axioms_manifested": true,
                "mathlib_imports": 0
            },
            "manifest": {
                "entries": 10,
                "permitted_leaves": 10,
                "drift": 0,
                "overdue": 0,
                "reentrant_adrs": 0
            },
            "tensions": {
                "open": 0,
                "total_score": 0.0
            },
            "plan_adrs": []
        });

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "adr_registry": dirty_registry
            });
        }

        let workflow = sample_workflow("boundary-fail");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_err());
        let err = res.err().unwrap().to_string();
        assert!(err.contains("SigmaKernel ADR boundary violation"), "Expected boundary error, got: {}", err);

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 1, "Zero promotions on boundary failure");
    }

    #[tokio::test]
    async fn test_execute_workflow_respects_skip_boundary_check() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, Some(KernelBoundaryConfig::default()), None);

        let dirty_registry = json!({
            "generated_utc": "2026-10-15T00:00:00Z",
            "version": "2.0",
            "lean": {
                "decls": 100,
                "sorry_total": 5,
                "sorry_manifested": false,
                "axioms_total": 0,
                "axioms_postulates": 0,
                "axioms_manifested": true,
                "mathlib_imports": 0
            },
            "manifest": {
                "entries": 10,
                "permitted_leaves": 10,
                "drift": 0,
                "overdue": 0,
                "reentrant_adrs": 0
            },
            "tensions": {
                "open": 0,
                "total_score": 0.0
            },
            "plan_adrs": []
        });

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "adr_registry": dirty_registry,
                "skip_boundary_check": true
            });
        }

        let workflow = sample_workflow("skip-boundary-ok");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_ok(), "Expected success with skip_boundary_check=true");

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 2, "Transition committed when boundary check skipped");
    }

    #[tokio::test]
    async fn test_sigma_kernel_new_primary_root_registry() {
        let (dir, ledger) = setup_test_repo();
        let state_dir = dir.path().join("state");
        std::fs::create_dir_all(&state_dir).unwrap();
        let root_registry_path = state_dir.join("adr_plan_registry.json");
        let registry_json = json!({
            "generated_utc": "2026-10-15T00:00:00Z",
            "version": "2.0",
            "lean": {
                "decls": 142,
                "sorry_total": 0,
                "sorry_manifested": true,
                "axioms_total": 5,
                "axioms_postulates": 0,
                "axioms_manifested": true,
                "mathlib_imports": 0
            },
            "manifest": {
                "entries": 18,
                "permitted_leaves": 13,
                "drift": 0,
                "overdue": 0,
                "reentrant_adrs": 0
            },
            "tensions": {
                "open": 0,
                "total_score": 0.0
            },
            "plan_adrs": []
        });
        std::fs::write(&root_registry_path, serde_json::to_string_pretty(&registry_json).unwrap()).unwrap();

        let kernel = SigmaKernel::new(ledger);
        assert_eq!(kernel.registry_path, Some(root_registry_path));

        let workflow = sample_workflow("root-registry-primary-ok");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_ok(), "Workflow should commit through verified root registry without fallback: {:?}", res);
    }

    #[tokio::test]
    async fn test_execute_workflow_rejects_continuous_slope_ub_violation() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 500, // alpha = 0.5
                "lf": 1000   // lf = 1.0 (continuous non-contractive bound)
            });
        }

        let workflow = sample_workflow("continuous-slope-ub-violation");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_err(), "Non-contractive continuous bound lf=1.0 must be rejected");
        let err = res.err().unwrap().to_string();
        assert!(
            err.contains("SlopeUB violation") || err.contains("continuous-discrete bound violation"),
            "Expected SlopeUB violation error, got: {}",
            err
        );

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 1, "Zero promotions on continuous SlopeUB violation");
    }

    #[tokio::test]
    async fn test_execute_workflow_rejects_eigenvalue_collapse() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 500,
                "lf": 800,
                "support_vectors": [
                    [1.0, 2.0, 3.0],
                    [2.0, 4.0, 6.0] // linearly dependent -> lambda_min = 0 -> condition number diverges
                ]
            });
        }

        let workflow = sample_workflow("eigenvalue-collapse");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_err(), "Linearly dependent support vectors must cause rejection");
        let err = res.err().unwrap().to_string();
        assert!(
            err.contains("Gram spectral gap violation") || err.contains("eigenvalue collapse"),
            "Expected eigenvalue collapse error, got: {}",
            err
        );

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 1, "Zero promotions on eigenvalue collapse");
    }

    #[tokio::test]
    async fn test_execute_workflow_rejects_discrete_margin_guard_violation() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 100,
                "lf": 500, // margin = 50
                "support_size_n": 5,
                "kappa": 1e18 // extremely high kappa causes perturbation >> 50
            });
        }

        let workflow = sample_workflow("margin-guard-violation");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_err(), "Perturbation exceeding discrete margin must cause rejection");
        let err = res.err().unwrap().to_string();
        assert!(
            err.contains("discrete margin guard violation") || err.contains("undetectable"),
            "Expected margin guard violation, got: {}",
            err
        );

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 1, "Zero promotions on margin guard violation");
    }

    #[tokio::test]
    async fn test_execute_workflow_enforces_support_cardinality_parity() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        // Transition 1 establishes support size N = 5
        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 500,
                "lf": 800,
                "support_size_n": 5
            });
        }

        let workflow1 = sample_workflow("transition-1-n5");
        let res1 = kernel.execute_workflow(workflow1).await;
        assert!(res1.is_ok(), "Transition 1 should commit cleanly: {:?}", res1);

        // Transition 2 attempts to change support cardinality to N = 7 without agreement
        {
            let mut state = kernel.current_state.lock().await;
            state.data["support_size_n"] = json!(7);
        }

        let workflow2 = sample_workflow("transition-2-divergent-n7");
        let res2 = kernel.execute_workflow(workflow2).await;
        assert!(res2.is_err(), "Transition 2 with divergent support cardinality N=7 must be rejected");
        let err = res2.err().unwrap().to_string();
        assert!(
            err.contains("support cardinality mismatch"),
            "Expected support cardinality mismatch error, got: {}",
            err
        );

        // Transition 3 continues with recorded N = 5, succeeds
        {
            let mut state = kernel.current_state.lock().await;
            state.data["support_size_n"] = json!(5);
        }

        let workflow3 = sample_workflow("transition-3-matching-n5");
        let res3 = kernel.execute_workflow(workflow3).await;
        assert!(res3.is_ok(), "Transition 3 with matching support cardinality N=5 should succeed: {:?}", res3);
    }

    #[tokio::test]
    async fn test_execute_workflow_records_power_iteration_certificate() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 500,
                "lf": 800,
                "support_vectors": [
                    [1.0, 0.0, 0.0],
                    [0.0, 1.0, 0.0],
                    [0.0, 0.0, 1.0]
                ]
            });
        }

        let workflow = sample_workflow("orthogonal-cert-workflow");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_ok(), "Workflow with orthogonal vectors must succeed: {:?}", res);

        let final_state = kernel.current_state.lock().await;
        let spectral_obj = &final_state.data["spectral_state"];
        assert_eq!(spectral_obj["support_size_n"], 3);
        assert_eq!(spectral_obj["residual_cert_valid"], true);

        let cert_obj = &final_state.data["power_iteration_certificate"];
        assert!(cert_obj.is_object());
        let res_min = cert_obj["residual"].as_f64().unwrap();
        assert!(res_min <= 1e-6);
        let lambda_lb = cert_obj["certified_lambda_lb"].as_f64().unwrap();
        assert!(lambda_lb > 0.0);
    }

    #[tokio::test]
    async fn test_execute_workflow_rejects_eigenvalue_collapse_under_stored_kappa() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 500,
                "lf": 800,
                "kappa": 1e36, // extreme prior/stored kappa scales rejection threshold
                "support_vectors": [
                    [1.0, 0.0],
                    [0.5, 0.5]
                ]
            });
        }

        let workflow = sample_workflow("ill-conditioned-stored-kappa");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_err(), "Extreme stored kappa must abort transition under scaled threshold");
        let err = res.err().unwrap().to_string();
        assert!(
            err.contains("Gram spectral gap violation") || err.contains("spectral gap collapse"),
            "Expected spectral gap collapse under stored kappa, got: {}",
            err
        );

        let history = kernel.ledger.get_ledger_history(10);
        assert_eq!(history.len(), 1, "Zero promotions on stored kappa spectral collapse");
    }

    #[tokio::test]
    async fn test_execute_workflow_records_shifted_gap_and_state_hash() {
        let (_dir, ledger) = setup_test_repo();
        let kernel = SigmaKernel::with_boundary(ledger, None, None);

        {
            let mut state = kernel.current_state.lock().await;
            state.data = json!({
                "alpha": 500,
                "lf": 800,
                "support_vectors": [
                    [1.0, 0.0, 0.0],
                    [0.0, 1.0, 0.0],
                    [0.0, 0.0, 1.0]
                ]
            });
        }

        let workflow = sample_workflow("shifted-gap-workflow");
        let res = kernel.execute_workflow(workflow).await;
        assert!(res.is_ok(), "Orthogonal vectors must succeed: {:?}", res);

        let final_state = kernel.current_state.lock().await;
        let delta = final_state.data["spectral_gap_delta"].as_f64().unwrap();
        assert!(delta > 0.0, "Delta must be positive: {}", delta);
        let q = final_state.data["convergence_ratio"].as_f64().unwrap();
        assert!(q < 1.0, "Convergence ratio must be < 1.0: {}", q);

        let hash_str = final_state.data["spectral_state_hash"].as_str().unwrap();
        assert_eq!(hash_str.len(), 64, "State hash must be 64-char hex string: {}", hash_str);
    }
}



