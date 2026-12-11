//! FP Calibration CLI: consent registration, event ingest, bucket read.

use std::process::ExitCode;
use std::sync::Arc;

use clap::{Parser, Subcommand};
use fp_calibration::*;

const USAGE_EXIT: u8 = 64;

#[derive(Parser, Debug)]
#[command(
    name = "fp-calibration",
    version,
    about = "FP Calibration Service: consent, anonymization, k-anonymity aggregation"
)]
struct Args {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand, Debug)]
enum Command {
    /// Register an org's calibration consent
    Consent {
        #[arg(long)]
        org: String,
        #[arg(long, default_value_t = true)]
        enabled: bool,
        /// all | selected
        #[arg(long, default_value = "all")]
        scope: String,
        /// Comma-separated repo list, used with --scope selected
        #[arg(long, default_value = "")]
        repos: String,
    },
    /// Ingest one FP event as JSON on stdin
    Ingest {
        /// Anonymizer salt, min 32 chars
        #[arg(long, default_value = "fp-calibration-dev-salt-0000000000001")]
        salt: String,
    },
    /// Run consent + ingest + aggregate in one process. The stores are
    /// in-memory, so consent and ingest must share a process to be observable.
    Pipeline {
        /// Anonymizer salt, min 32 chars
        #[arg(long, default_value = "fp-calibration-dev-salt-0000000000001")]
        salt: String,
        /// Print the audit trail
        #[arg(long, default_value_t = false)]
        audit: bool,
    },
    /// Print the anonymizer field-treatment spec
    Spec,
    /// Print the k-anonymity threshold and deletion window
    Policy,
    /// Exercise the deletion path: seed, churn, sweep.
    ///
    /// One subcommand rather than three because the stores are in-memory. A
    /// `churn` in one process and a `sweep` in another would be sweeping an
    /// empty store, which reports success and deletes nothing. That is a demo
    /// that cannot demonstrate the thing it is a demo of.
    ///
    /// Payload: { "consents": [...], "events": [...], "churn_org": "beta" }
    Deletion {
        /// The clock the sweep evaluates against. Defaults to now, which is
        /// before the 30-day window, so the sweep reports nothing due. Pass a
        /// date past the window to exercise removal.
        #[arg(long)]
        now: Option<String>,
        #[arg(long, default_value_t = false)]
        live: bool,
        #[arg(long, default_value_t = false)]
        confirm_destructive: bool,
    },
}

#[tokio::main]
async fn main() -> ExitCode {
    let args = Args::parse();

    let consent_store = Arc::new(InMemoryConsentStore::new());
    let calibration_store = Arc::new(InMemoryCalibrationStore::new());
    let audit = Arc::new(AuditTrail::new());
    let output = match args.command {
        Command::Consent { org, enabled, scope, repos } => {
            let mut consent = match scope.as_str() {
                "selected" => consent_selected_repos(
                    org.clone(),
                    repos.split(',').filter(|s| !s.is_empty()).map(str::to_string).collect(),
                ),
                _ => consent_all_repos(org.clone(), enabled),
            };
            consent.enabled = enabled;
            let org_out = consent.org_id.clone();
            let enabled_out = consent.enabled;
            let scope_out = consent.scope.wire_name();
            let included = consent.included_repos.clone();
            if let Err(e) = consent_store.put(consent).await {
                eprintln!("consent store: {e}");
                return ExitCode::from(USAGE_EXIT);
            }
            serde_json::json!({
                "status": "registered",
                "org_id": org_out,
                "enabled": enabled_out,
                "scope": scope_out,
                "included_repos": included,
            })
        }
        Command::Ingest { salt } => {
            let anonymizer = match Anonymizer::new(salt) {
                Ok(a) => Arc::new(a),
                Err(e) => {
                    eprintln!("salt: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            };
            let aggregator = Aggregator::new(
                consent_store.clone(),
                calibration_store.clone(),
                anonymizer,
                audit.clone(),
            );
            let mut input = String::new();
            if let Err(e) = std::io::Read::read_to_string(&mut std::io::stdin(), &mut input) {
                eprintln!("stdin: {e}");
                return ExitCode::from(USAGE_EXIT);
            }
            let events: Vec<FpEvent> = match serde_json::from_str(&input) {
                Ok(v) => v,
                Err(e) => {
                    eprintln!("parse: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            };
            let single = events.len() == 1;
            let mut results = Vec::new();
            for event in events {
                match aggregator.ingest(event).await {
                    Ok(r) => results.push(r),
                    Err(e) => {
                        eprintln!("ingest: {e}");
                        return ExitCode::from(USAGE_EXIT);
                    }
                }
            }
            let buckets = calibration_store.buckets().await.unwrap_or_default();
            if single {
                serde_json::json!({ "result": results[0], "buckets": buckets })
            } else {
                serde_json::json!({ "results": results, "buckets": buckets })
            }
        }
        Command::Pipeline { salt, audit: show_audit } => {
            let anonymizer = match Anonymizer::new(salt) {
                Ok(a) => Arc::new(a),
                Err(e) => {
                    eprintln!("salt: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            };
            let aggregator = Aggregator::new(
                consent_store.clone(),
                calibration_store.clone(),
                anonymizer,
                audit.clone(),
            );

            let mut input = String::new();
            if let Err(e) = std::io::Read::read_to_string(&mut std::io::stdin(), &mut input) {
                eprintln!("stdin: {e}");
                return ExitCode::from(USAGE_EXIT);
            }
            let payload: PipelineInput = match serde_json::from_str(&input) {
                Ok(v) => v,
                Err(e) => {
                    eprintln!("parse: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            };

            for consent in payload.consents {
                if let Err(e) = consent_store.put(consent).await {
                    eprintln!("consent store: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            }

            let mut results = Vec::new();
            for event in payload.events {
                match aggregator.ingest(event).await {
                    Ok(r) => results.push(r),
                    Err(e) => {
                        eprintln!("ingest: {e}");
                        return ExitCode::from(USAGE_EXIT);
                    }
                }
            }

            let buckets = calibration_store.buckets().await.unwrap_or_default();
            let mut out = serde_json::json!({ "results": results, "buckets": buckets });
            if show_audit {
                out["audit"] = serde_json::to_value(audit.entries().await).unwrap_or_default();
            }
            out
        }
        Command::Deletion { now, live, confirm_destructive } => {
            let anonymizer = match Anonymizer::new("fp-calibration-dev-salt-0000000000001") {
                Ok(a) => Arc::new(a),
                Err(e) => {
                    eprintln!("salt: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            };
            let aggregator = Aggregator::new(
                consent_store.clone(),
                calibration_store.clone(),
                anonymizer,
                audit.clone(),
            );

            let mut input = String::new();
            if let Err(e) = std::io::Read::read_to_string(&mut std::io::stdin(), &mut input) {
                eprintln!("stdin: {e}");
                return ExitCode::from(USAGE_EXIT);
            }
            let payload: DeletionScenario = match serde_json::from_str(&input) {
                Ok(v) => v,
                Err(e) => {
                    eprintln!("parse: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            };

            for consent in payload.consents {
                if let Err(e) = consent_store.put(consent).await {
                    eprintln!("consent: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            }
            for event in payload.events {
                if let Err(e) = aggregator.ingest(event).await {
                    eprintln!("ingest: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            }

            let mut out = serde_json::json!({});
            if let Some(org) = payload.churn_org {
                let sched = match aggregator.on_churn(&org).await {
                    Ok(s) => s,
                    Err(e) => {
                        eprintln!("churn: {e}");
                        return ExitCode::from(USAGE_EXIT);
                    }
                };
                out["churn"] = serde_json::to_value(&sched).unwrap_or_default();

                let now = match &now {
                    Some(s) => match chrono::DateTime::parse_from_rfc3339(s) {
                        Ok(t) => t.with_timezone(&chrono::Utc),
                        Err(e) => {
                            eprintln!("--now: {e}");
                            return ExitCode::from(USAGE_EXIT);
                        }
                    },
                    None => chrono::Utc::now(),
                };
                let mode = if live { SweepMode::Live } else { SweepMode::DryRun };
                let destructive = if confirm_destructive {
                    Destructive::Confirmed
                } else {
                    Destructive::Refused
                };
                let sweep = match aggregator.deletion_sweep(mode, destructive, now).await {
                    Ok(s) => s,
                    Err(e) => {
                        eprintln!("sweep: {e}");
                        return ExitCode::from(USAGE_EXIT);
                    }
                };
                out["sweep"] = serde_json::to_value(&sweep).unwrap_or_default();
            }

            let remaining = match calibration_store.all_events().await {
                Ok(r) => r,
                Err(e) => {
                    eprintln!("store: {e}");
                    return ExitCode::from(USAGE_EXIT);
                }
            };
            out["events_remaining"] = serde_json::json!(remaining.len());
            out["distinct_orgs_remaining"] = serde_json::json!(
                remaining.iter().map(|e| e.org_hash.clone()).collect::<std::collections::HashSet<_>>().len()
            );
            out
        }
        Command::Spec => {
            let spec: Vec<_> = ANONYMIZER_SPEC
                .iter()
                .map(|(field, treatment)| {
                    serde_json::json!({
                        "field": field,
                        "treatment": format!("{treatment:?}").to_lowercase(),
                    })
                })
                .collect();
            serde_json::json!({ "anonymizer_spec": spec })
        }
        Command::Policy => serde_json::json!({
            "k_anonymity_threshold": K_ANONYMITY_THRESHOLD,
            "deletion_window_days": DELETION_WINDOW_DAYS,
            "salt_rotation_days": SALT_ROTATION_DAYS,
        }),
    };

    match serde_json::to_string_pretty(&output) {
        Ok(s) => {
            println!("{s}");
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("serialize: {e}");
            ExitCode::from(USAGE_EXIT)
        }
    }
}
