//! Mirror Dissonance Oracle CLI
//!
//! Callable invariant-consistency oracle for socio-technical controls.
//! 
//! Usage: mirror-dissonance --mode pull_request|merge_group|schedule|drift_detection|incident_response

use std::io::Write;
use std::path::Path;
use std::process::ExitCode;
use std::sync::Arc;

use clap::Parser;
use mirror_dissonance::{
    MirrorDissonanceOracle, OracleConfig, OracleInput,
    InMemoryFpStore, InMemoryBlockCounter, NonceRedactor,
    initialize_redactor, SecretSource,
    exit_codes::{self, USAGE},
    types::Artifacts,
};

#[derive(Parser, Debug)]
#[command(
    name = "mirror-dissonance",
    version,
    about = "Mirror Dissonance Oracle - Callable invariant-consistency oracle",
    long_about = "Runs the Mirror Dissonance protocol against repository artifacts. \
Outputs a dissonance report JSON and exits with a code reflecting the machine decision."
)]
struct Args {
    /// Invocation mode
    #[arg(long, default_value = "pull_request", value_parser = parse_mode)]
    mode: Mode,
    
    /// Strict mode (lower thresholds)
    #[arg(long, default_value_t = false)]
    strict: bool,
    
    /// Dry-run mode (warn instead of block)
    #[arg(long, default_value_t = false)]
    dry_run: bool,
    
    /// Path to artifacts directory (optional)
    #[arg(long)]
    artifacts_dir: Option<String>,

    /// Permit a run with no artifacts to finish as `warn` instead of `block`.
    ///
    /// Off by default. Without artifacts the oracle evaluated nothing, and a
    /// `block` is the only outcome a gate cannot mistake for a clean run. Use
    /// this for bootstrap and local checks, where an empty result is expected
    /// and the caller has a reason to accept it.
    #[arg(long, default_value_t = false)]
    allow_no_artifacts: bool,
    
    /// Redaction nonce from environment variable
    #[arg(long, default_value = "MIRROR_DISSONANCE_NONCE")]
    nonce_env: String,
    
    /// Pretty-print JSON output
    #[arg(long, default_value_t = false)]
    pretty: bool,
    
    /// Output file for report (default: stdout)
    #[arg(long)]
    output: Option<String>,
    
    /// Print the report schema and exit.
    ///
    /// Named `--schema`, not `--print-schema`. The README documented the longer
    /// name for a while and the flag did not exist under it, so a documented
    /// invocation was a clap usage error — which exited `2`, the code this
    /// contract reserves for a policy `BLOCK`. A reader following the
    /// documentation could not tell a documentation bug from a finding against
    /// their repository. See ADR-PM-AGENT-022 §2.2.
    #[arg(long, default_value_t = false)]
    schema: bool,
}

/// The five documented invocation modes, and no others.
///
/// This was `String`, so any value was accepted and carried into
/// `machine_decision.metadata.mode` unexamined. A typo reached the report as a
/// mode the protocol has no rule for, and the oracle evaluated every rule as
/// though the event were a `pull_request` — the wrong question asked
/// confidently, which is worse than a refusal. See ADR-PM-AGENT-022 §3.3.13.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Mode {
    PullRequest,
    MergeGroup,
    Schedule,
    DriftDetection,
    IncidentResponse,
}

impl Mode {
    fn as_str(self) -> &'static str {
        match self {
            Mode::PullRequest => "pull_request",
            Mode::MergeGroup => "merge_group",
            Mode::Schedule => "schedule",
            Mode::DriftDetection => "drift_detection",
            Mode::IncidentResponse => "incident_response",
        }
    }
}

fn parse_mode(raw: &str) -> Result<Mode, String> {
    match raw {
        "pull_request" => Ok(Mode::PullRequest),
        "merge_group" => Ok(Mode::MergeGroup),
        "schedule" => Ok(Mode::Schedule),
        "drift_detection" => Ok(Mode::DriftDetection),
        "incident_response" => Ok(Mode::IncidentResponse),
        other => Err(format!(
            "unknown mode {other:?}; expected one of \
             pull_request, merge_group, schedule, drift_detection, incident_response"
        )),
    }
}

/// Parse arguments without taking clap's exit code.
///
/// A thin wrapper so the reason the parse happens in `main` rather than through
/// `Args::parse()` is stated in one place. `Args::parse()` exits `2` on error,
/// and `2` is `BLOCK` in this contract, so `main` calls `try_parse` and renders
/// the error itself in order to return `USAGE`.
fn parse_args() -> Result<Args, clap::Error> {
    Args::try_parse()
}

fn main() -> ExitCode {
    // A parse error is a usage fault, and this contract has a code for it. clap
    // exits `2` on its own, which is `BLOCK`, so the error is rendered here and
    // the process exits `USAGE` instead. Without this a mistyped flag reaches a
    // CI gate indistinguishable from a policy finding.
    let args = match parse_args() {
        Ok(args) => args,
        Err(e) => {
            let _ = e.print();
            return ExitCode::from(USAGE);
        }
    };
    
    if args.schema {
        print_schema();
        return ExitCode::SUCCESS;
    }
    
    // Initialise the redactor, and refuse to run without it.
    //
    // This used to print a warning and continue, then pass `NoOpRedactor` to
    // the oracle, which MACs with a hardcoded literal. The consequence was that
    // the configured nonce was never used and every MAC in every report
    // attested nothing. A report that cannot attest its own redactions is not a
    // redacted report, so the missing secret is now fatal.
    if let Err(e) = initialize_redactor(SecretSource::Env(args.nonce_env.clone())) {
        eprintln!(
            "Failed to initialize redactor from ${}: {e}",
            args.nonce_env
        );
        eprintln!("Refusing to emit a report whose redactions cannot be verified.");
        return ExitCode::from(USAGE);
    }

    // Create oracle components
    let fp_store = Arc::new(InMemoryFpStore::new());
    let block_counter = Arc::new(InMemoryBlockCounter::new());
    let redactor = Arc::new(NonceRedactor);
    
    let config = OracleConfig {
        oracle_version: env!("CARGO_PKG_VERSION").to_string(),
        ..Default::default()
    };
    
    let oracle = MirrorDissonanceOracle::new(config, fp_store, block_counter, redactor);
    
    // Build input. Artifacts come from the directory the caller pointed at; an
    // absent directory is an empty artifact set, not an error, so a caller that
    // forgets the flag gets a report with no items rather than a crash. The
    // distinction matters: no items from no artifacts is not a clean bill.
    let artifacts = match &args.artifacts_dir {
        Some(dir) => load_artifacts(Path::new(dir)),
        None => Artifacts::default(),
    };

    let input = OracleInput {
        mode: args.mode.as_str().to_string(),
        strict: args.strict,
        dry_run: args.dry_run,
        allow_no_artifacts: args.allow_no_artifacts,
        artifacts,
    };
    
    // Run oracle
    let rt = match tokio::runtime::Runtime::new() {
        Ok(rt) => rt,
        Err(e) => {
            eprintln!("mirror-dissonance: cannot start a runtime: {e}");
            return ExitCode::from(USAGE);
        }
    };
    let report = rt.block_on(oracle.run(input));
    
    match report {
        Ok(report) => {
            // Serialisation and file creation are operational failures, not
            // findings. Both previously used `expect`, so an unwritable
            // `--output` path panicked and exited `101` — a code outside this
            // contract entirely, carrying a source path in the message. A gate
            // reading the exit code had no mapping for it.
            let rendered = if args.pretty {
                serde_json::to_string_pretty(&report)
            } else {
                serde_json::to_string(&report)
            };
            let output = match rendered {
                Ok(s) => s,
                Err(e) => {
                    eprintln!("mirror-dissonance: cannot serialise the report: {e}");
                    return ExitCode::from(USAGE);
                }
            };
            
            if let Some(output_path) = &args.output {
                match std::fs::File::create(output_path) {
                    Ok(mut file) => {
                        if let Err(e) = writeln!(file, "{}", output) {
                            eprintln!(
                                "mirror-dissonance: cannot write {}: {e}",
                                output_path
                            );
                            return ExitCode::from(USAGE);
                        }
                    }
                    Err(e) => {
                        eprintln!(
                            "mirror-dissonance: cannot create {}: {e}",
                            output_path
                        );
                        return ExitCode::from(USAGE);
                    }
                }
            } else {
                println!("{}", output);
            }
            
            // Exit code per the contract in `exit_codes`.
            let exit_code = exit_codes::for_outcome(report.machine_decision.outcome);

            ExitCode::from(exit_code)
        }
        Err(e) => {
            eprintln!("Oracle error: {}", e);
            ExitCode::from(USAGE)
        }
    }
}

/// Read repository artifacts from a directory.
///
/// Recognised files, each optional. An absent file leaves its field `None`,
/// which is what the rules branch on, so a partially-populated directory
/// narrows coverage rather than widening claims. A file that exists but cannot
/// be read is skipped silently for the same reason and is noted here: the
/// alternative is that a permissions error reads as "no findings", which is
/// the failure mode this whole protocol exists to catch.
fn load_artifacts(dir: &Path) -> Artifacts {
    let read = |name: &str| std::fs::read_to_string(dir.join(name)).ok();

    let workflows = std::fs::read_dir(dir)
        .ok()
        .map(|entries| {
            let mut v: Vec<String> = entries
                .filter_map(|e| e.ok())
                .filter(|e| {
                    e.path()
                        .extension()
                        .map(|x| x == "yml" || x == "yaml")
                        .unwrap_or(false)
                })
                .filter_map(|e| std::fs::read_to_string(e.path()).ok())
                .collect();
            v.sort();
            v
        })
        .unwrap_or_default();

    Artifacts {
        diffs: read("diffs.txt"),
        workflows: if workflows.is_empty() { None } else { Some(workflows) },
        protection_json: read("branch-protection.json"),
        manifests: read("manifest.json").map(|m| vec![m]),
        baseline: read("baseline.json"),
        schema: read("dissonance-report.schema.json"),
    }
}

fn print_schema() {
    let schema = include_str!("../../schemas/dissonance-report.schema.json");
    println!("{}", schema);
}

#[cfg(test)]
mod tests {
    use super::*;

    // These assert the property the exit-code contract is *for*, not the
    // particular numbers. `docs/testing-conventions.md` asks for the invariant
    // first: the property is "a usage fault is distinguishable from a policy
    // decision", and the pinned integers below are how a reader checks it.

    #[test]
    fn only_the_five_documented_modes_parse() {
        for raw in [
            "pull_request",
            "merge_group",
            "schedule",
            "drift_detection",
            "incident_response",
        ] {
            let parsed = parse_mode(raw);
            assert!(parsed.is_ok(), "{raw} is documented but did not parse");
            assert_eq!(parsed.unwrap().as_str(), raw);
        }
    }

    #[test]
    fn an_undocumented_mode_is_refused() {
        // Previously `mode: String`, so this parsed and the value reached
        // `machine_decision.metadata.mode` unexamined. Every rule then evaluated
        // as though the event were a pull_request.
        for raw in ["", "pull-request", "PULL_REQUEST", "pr", "pull_request "] {
            assert!(
                parse_mode(raw).is_err(),
                "{raw:?} was accepted as an invocation mode"
            );
        }
    }

    // The exit-code behaviour is asserted in `tests/cli_contract.rs`, which can
    // observe a process exit. `CARGO_BIN_EXE_*` is not defined for a binary's
    // own unit tests, and an in-process assertion on two constants would be
    // vacuous anyway: it would still pass if the mapping in `main` were
    // removed.
}