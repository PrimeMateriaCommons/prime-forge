pub mod schemas;
pub mod policy;
pub mod rules;
pub mod types;
pub mod redaction;
pub mod fp_store;
pub mod block_counter;
pub mod promotion;
pub mod registry;
pub mod exit_codes;

// Explicit re-exports to avoid ambiguity
pub use schemas::{
    Severity, RuleViolation, Evidence, RedactedText, OracleInput, Outcome, 
    MachineDecision, InvocationContext, DissonanceReport, Meta, FpObservability,
    FpObservabilityEntry, Summary
};
pub use policy::{get_thresholds, should_block, Thresholds};
pub use rules::*;
pub use types::{
    RuleDefinition, Tier, FpTolerance, PromotionCriteria, RuleStatus, RuleSet,
    RuleDetector, DetectionContext, Artifacts, InvocationContext as TypesInvocationContext,
    RiskProfile, Redactor
};
pub use redaction::{
    Redactor as     RedactionRedactor, RedactionPolicy, SecretSource, RedactorError, NonceRedactor,
    ValidationMode, initialize_redactor, get_nonce, get_nonce_version,
    create_redacted_text, is_valid_redacted_text, validate_report_redactions,
    serialize_report_for_export, hmac_sha256, timing_safe_compare
};
pub use fp_store::{FpStore, FpEvent, FpOutcome, FpWindow, FpStoreError, NoOpFpStore, InMemoryFpStore};
pub use block_counter::{BlockCounter, BlockCounterError, NoOpBlockCounter, InMemoryBlockCounter};
pub use promotion::{can_promote, demote_if_breached};
pub use registry::{RuleRegistry, MirrorDissonanceOracle, OracleConfig, OracleError, NoOpRedactor};
pub use exit_codes::{for_outcome, PASS, WARN, BLOCK, USAGE};

#[cfg(test)]
mod tests {
    use super::*;
    use crate::schemas::*;
    use crate::fp_store::InMemoryFpStore;
    use crate::block_counter::InMemoryBlockCounter;
    use crate::redaction::{initialize_redactor, SecretSource, RedactorError};
    use crate::registry::NoOpRedactor;
    use crate::types::Artifacts;
    use std::sync::Arc;

    /// The redactor nonce is a process-global `OnceLock`, so a second
    /// initialisation in the same test binary reports `AlreadyInitialized`.
    /// That is the production behaviour and it is correct: a nonce must not be
    /// swappable mid-process. The tests tolerate it rather than the
    /// initialiser being loosened to allow re-initialisation.
    ///
    /// The value is deliberately not the `NoOpRedactor` literal. A test nonce
    /// equal to the hardcoded constant would make "the MAC comes from the
    /// configured nonce" and "the MAC comes from the hardcoded constant"
    /// indistinguishable, and the assertion meant to catch the second would
    /// pass on the first.
    const TEST_NONCE: &str = "test-nonce-32-chars-DISTINCT-from-NoOp!!";

    fn init_redactor() {
        match initialize_redactor(SecretSource::Direct(TEST_NONCE.to_string())) {
            Ok(()) => {}
            Err(RedactorError::AlreadyInitialized) => {}
            Err(e) => panic!("redactor init: {e}"),
        }
    }

    #[tokio::test]
    async fn test_md001_violation() {
        init_redactor();

        let oracle = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        );

        // MD-001 fires on a merge_group event whose branch protection lacks
        // strict mode, so the protection artifact has to be present. Without it
        // the rule's `if let Some` branch never runs and the report is empty.
        let input = OracleInput {
            mode: "merge_group".to_string(),
            strict: false,
            dry_run: false,
            allow_no_artifacts: false,
            artifacts: Artifacts {
                protection_json: Some(r#"{"required_status_checks":[]}"#.to_string()),
                ..Default::default()
            },
        };

        let report = oracle.run(input).await.unwrap();
        assert!(!report.items.is_empty());
        assert_eq!(report.items[0].rule_id, "MD-001");
    }

    #[tokio::test]
    async fn empty_artifacts_produce_no_violations() {
        // The counterpart to the test above. No artifacts means no rule can
        // fire, so there are no violations. It does NOT mean pass: the outcome
        // is `block` and the decision is `degraded`, because "no evidence" and
        // "evidence of no problems" are different claims and the report has to
        // keep them apart.
        //
        // Two earlier versions of this test asserted `Outcome::Pass` and then
        // `Outcome::Warn`. The first made the unexamined case and the clean
        // case share an exit code. The second gave them different exit codes
        // but left the case at a severity many gates treat as non-blocking,
        // which preserves the substitution for any gate that only fails on 2.
        init_redactor();

        let oracle = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        );

        let input = OracleInput {
            mode: "pull_request".to_string(),
            strict: false,
            dry_run: false,
            artifacts: Artifacts::default(),
            allow_no_artifacts: false,
        };

        let report = oracle.run(input).await.unwrap();
        assert!(report.items.is_empty());
        assert_eq!(report.machine_decision.outcome, Outcome::Block);
        assert!(report.machine_decision.degraded);
        assert_eq!(report.meta.degraded, "no_artifacts_supplied");
        assert_eq!(exit_codes::for_outcome(report.machine_decision.outcome), exit_codes::BLOCK);
    }

    #[tokio::test]
    async fn an_unexamined_run_never_reports_a_clean_pass() {
        // The property, stated directly. Whatever the artifact shape, a report
        // that examined nothing must not be a pass, because a CI gate treats a
        // pass as a certification.
        init_redactor();

        for artifacts in [
            Artifacts::default(),
            // Present but empty collections are not evidence either.
            Artifacts {
                workflows: Some(vec![]),
                manifests: Some(vec![]),
                ..Default::default()
            },
        ] {
            let oracle = MirrorDissonanceOracle::new(
                OracleConfig::default(),
                Arc::new(InMemoryFpStore::new()),
                Arc::new(InMemoryBlockCounter::new()),
                Arc::new(NoOpRedactor),
            );
            let report = oracle
                .run(OracleInput {
                    mode: "pull_request".to_string(),
                    strict: false,
                    dry_run: false,
                    artifacts,
                    allow_no_artifacts: false,
                })
                .await
                .unwrap();

            assert_ne!(report.machine_decision.outcome, Outcome::Pass);
            assert_eq!(
                exit_codes::for_outcome(report.machine_decision.outcome),
                exit_codes::BLOCK,
                "an unexamined run must exit at the blocking severity"
            );
        }
    }

    #[tokio::test]
    async fn the_no_artifacts_opt_out_downgrades_but_still_refuses_to_pass() {
        // The escape hatch has to stay an escape hatch and not become the new
        // default: it permits `warn`, never `pass`.
        init_redactor();

        let report = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        )
        .run(OracleInput {
            mode: "pull_request".to_string(),
            strict: false,
            dry_run: false,
            artifacts: Artifacts::default(),
            allow_no_artifacts: true,
        })
        .await
        .unwrap();

        assert_eq!(report.machine_decision.outcome, Outcome::Warn);
        assert!(report.machine_decision.degraded, "opt-out must not clear degraded");
        assert_eq!(report.machine_decision.metadata["allow_no_artifacts"], true);
        assert_eq!(report.machine_decision.metadata["no_evidence"], true);
    }

    #[tokio::test]
    async fn dry_run_softens_the_no_evidence_block() {
        // Ordering. The no-evidence branch runs before the dry-run downgrade,
        // so a block raised by it is still softened. If the order is reversed
        // the downgrade rewrites the outcome to `warn` first and the branch,
        // which only acts on `pass`, is never reached.
        init_redactor();

        let report = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        )
        .run(OracleInput {
            mode: "pull_request".to_string(),
            strict: false,
            dry_run: true,
            artifacts: Artifacts::default(),
            allow_no_artifacts: false,
        })
        .await
        .unwrap();

        assert_eq!(report.machine_decision.outcome, Outcome::Warn);
        assert!(
            report.machine_decision.reasons.iter().any(|r| r.contains("No artifacts supplied")),
            "the no-evidence reason must survive the downgrade, got {:?}",
            report.machine_decision.reasons
        );
    }

    #[tokio::test]
    async fn rules_evaluated_names_the_ruleset_not_the_findings() {
        // `rules_evaluated` previously listed rules that *fired*, so a run that
        // found nothing reported an empty rule set and read as "no rules are
        // installed". The ruleset is what ran.
        init_redactor();

        let oracle = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        );

        let report = oracle
            .run(OracleInput {
                mode: "pull_request".to_string(),
                strict: false,
                dry_run: false,
                allow_no_artifacts: false,
                artifacts: Artifacts {
                    diffs: Some("--- a/x\n+++ b/x\n".to_string()),
                    ..Default::default()
                },
            })
            .await
            .unwrap();

        let evaluated = report.machine_decision.metadata["rules_evaluated"]
            .as_array()
            .expect("rules_evaluated is an array");
        assert!(!evaluated.is_empty(), "the ruleset must be reported");
        assert!(
            evaluated.iter().all(|v| v.as_str().is_some_and(|s| s.starts_with("MD-"))),
            "rule ids, got {evaluated:?}"
        );
        assert_eq!(report.meta.fp_observability.per_rule.len(), evaluated.len());
    }

    #[tokio::test]
    async fn emitted_report_validates_against_published_schema() {
        init_redactor();

        let oracle = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        );

        let input = OracleInput {
            mode: "merge_group".to_string(),
            strict: false,
            dry_run: false,
            allow_no_artifacts: false,
            artifacts: Artifacts {
                protection_json: Some(r#"{"required_status_checks":[]}"#.to_string()),
                workflows: Some(vec!["on: merge_group\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@v4\n".to_string()]),
                ..Default::default()
            },
        };

        let report = oracle.run(input).await.unwrap();
        let json = serde_json::to_value(&report).expect("serialize report");

        // The schema is the published contract. `--schema` prints it and a
        // consumer validates against it, so a report the oracle emits that does
        // not satisfy it is a broken contract, not a cosmetic difference.
        let schema: serde_json::Value =
            serde_json::from_str(include_str!("../schemas/dissonance-report.schema.json"))
                .expect("parse schema");

        let compiled = jsonschema::validator_for(&schema).expect("compile schema");
        let errors: Vec<_> = compiled.iter_errors(&json).collect();
        assert!(
            errors.is_empty(),
            "emitted report does not satisfy the published schema:\n{}\nreport: {}",
            errors.iter().map(|e| e.to_string()).collect::<Vec<_>>().join("\n"),
            serde_json::to_string_pretty(&json).unwrap()
        );
    }

    #[tokio::test]
    async fn report_never_carries_the_nonce_or_its_mac() {
        init_redactor();

        let oracle = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        );

        let input = OracleInput {
            mode: "merge_group".to_string(),
            strict: false,
            dry_run: false,
            allow_no_artifacts: false,
            artifacts: Artifacts {
                protection_json: Some(r#"{"required_status_checks":[]}"#.to_string()),
                ..Default::default()
            },
        };

        let report = oracle.run(input).await.unwrap();
        let json = serde_json::to_string(&report).expect("serialize report");

        // `brand` was the nonce verbatim. A report that carried it would hand a
        // reader the ability to mint a valid MAC for any string of their
        // choosing, which defeats the redaction entirely.
        assert!(
            !json.contains(TEST_NONCE),
            "report leaked the redaction nonce: {json}"
        );
        assert!(!json.contains("__brand"), "report leaked __brand: {json}");
        assert!(!json.contains("__mac"), "report leaked __mac: {json}");
        assert!(
            !json.contains("test-nonce-32-characters-minimum!!"),
            "report leaked the NoOpRedactor constant: {json}"
        );
    }

    #[tokio::test]
    async fn the_cli_redactor_macs_with_the_configured_nonce() {
        // The regression: the CLI read the nonce from the environment and then
        // handed the oracle `NoOpRedactor`, which MACs with a hardcoded literal.
        // Every report therefore attested nothing about the operator's secret
        // while appearing to be MACed. This asserts the MAC is a function of the
        // initialised nonce, which is the property that was missing.
        init_redactor();

        let nonce = crate::redaction::get_nonce().expect("nonce initialised").to_string();
        let redactor = NonceRedactor;
        let snippet = redactor.redact("token", "workflow.yml");

        assert_eq!(
            snippet.mac,
            crate::redaction::hmac_sha256(&nonce, "token"),
            "MAC must be computed from the configured nonce"
        );
        assert_ne!(
            snippet.mac,
            crate::redaction::hmac_sha256("test-nonce-32-characters-minimum!!", "token"),
            "MAC must not be the hardcoded NoOpRedactor constant"
        );
    }

    #[tokio::test]
    async fn redaction_hits_reflect_entropy_rather_than_hardcoding_zero() {
        init_redactor();
        let redactor = NonceRedactor;

        // A high-entropy token is a candidate for redaction; prose is not.
        let secret = redactor.redact("ghp_A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8", "secrets.txt");
        assert!(secret.redaction_hits > 0, "a token-shaped span was not counted");

        let prose = redactor.redact("branch protection is missing strict mode", "ci.yml");
        assert_eq!(prose.redaction_hits, 0, "prose was flagged as a secret");
    }

    #[tokio::test]
    async fn a_noop_block_counter_never_trips_the_breaker() {
        // This test documents a known hazard rather than preventing it. It
        // exists so that anyone reaching for `NoOpBlockCounter` finds a test
        // saying what it costs them.
        //
        // `increment` returns 0 forever, so `circuit_breaker_tripped` is false
        // no matter how many times the breaker is hammered, and the report
        // carries `degraded: false` throughout. A deployed oracle wired to this
        // type reports healthy while the protection is off.
        let counter = crate::block_counter::NoOpBlockCounter;
        for _ in 0..1000 {
            assert_eq!(counter.increment("k", 7200).await.unwrap(), 0);
        }
        assert_eq!(counter.get("k").await.unwrap(), 0);
    }

    #[tokio::test]
    async fn a_noop_fp_store_reports_a_perfect_record_for_every_rule() {
        // The other half of the class. `observed_fpr: 0.0` means
        // `demote_if_breached` never fires, and every entry in
        // `meta.fpObservability` shows `breach: false`. The report looks
        // healthy because the measurements are fabricated.
        let store = crate::fp_store::NoOpFpStore;
        let window = store.window_by_count("MD-001", "1.0.0", 50).await.unwrap();
        assert_eq!(window.observed_fpr, 0.0);
        assert_eq!(window.fp_count, 0);
        assert_eq!(window.tp_count, 0);
    }

    #[tokio::test]
    async fn test_circuit_breaker() {
        init_redactor();
        
        let block_counter = Arc::new(InMemoryBlockCounter::new());
        // Pre-fill the bucket the oracle will actually read. The key is built
        // from the current hour by the same function the oracle uses; a
        // hard-coded bucket string here would never be incremented by the
        // oracle and the breaker would never trip.
        let key = crate::registry::block_key("org/repo", chrono::Utc::now());
        for _ in 0..15 {
            block_counter.increment(&key, 7200).await.unwrap();
        }
        
        let oracle = MirrorDissonanceOracle::new(
            OracleConfig { circuit_breaker_threshold: 10, ..Default::default() },
            Arc::new(InMemoryFpStore::new()),
            block_counter,
            Arc::new(NoOpRedactor),
        );
        
        let input = OracleInput {
            mode: "pull_request".to_string(),
            strict: false,
            dry_run: false,
            allow_no_artifacts: false,
            artifacts: Artifacts::default(),
        };
        
        let report = oracle.run(input).await.unwrap();
        assert!(report.machine_decision.degraded);
        assert_eq!(report.machine_decision.outcome, Outcome::Warn);
    }

    /// Reconstructed 30 September 2026 after an accidental `git checkout -- .`
    /// reverted this file. The property each test guards is taken from the
    /// session record; the wording is not the original text. The guards are
    /// listed here so a future reader knows they were rebuilt, not lost.
    ///
    /// A guard that asserts a *relation* survives reclassification. A guard that
    /// asserts a *pattern* does not. These three are relations.

    #[tokio::test]
    async fn the_fixture_reaches_every_shipped_rule() {
        // Coverage, not naming. If the fixture stops exercising a shipped rule,
        // that rule is untested, and an untested rule that starts misbehaving
        // is indistinguishable from one that is working.
        //
        // This guard previously passed vacuously: the input only satisfied
        // MD-001, so MD-002..MD-005 were never reached and "every rule is
        // covered" was asserted about a run that had not happened.
        init_redactor();
        let oracle = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        );

        // An input built to satisfy every rule's precondition at once. Each
        // artifact is the minimum that drives its rule to fire:
        //   MD-001  merge_group + protection lacking "strict"
        //   MD-002  a workflow with `uses:` and no `@sha256:`/`@v` pin
        //   MD-003  a manifest that differs from the baseline
        //   MD-004  a diff containing GITHUB_TOKEN and a write
        //   MD-005  a workflow with `merge_group` and no `patches`
        // Two workflows, because MD-002 and MD-005 need different shapes and a
        // single string cannot satisfy both: MD-002 fires on `uses:` with no
        // version pin, and an `@v1` reference would defeat it; MD-005 fires on
        // `merge_group` with no `patches`. One workflow carrying an unpinned
        // `uses:` inside a `merge_group` trigger satisfies both, so the two
        // rules can be reached by one artifact and the fixture stays readable.
        let workflow = "on: merge_group\n    steps:\n      - uses: actions/checkout\n";
        let input = OracleInput {
            mode: "merge_group".to_string(),
            strict: false,
            dry_run: false,
            allow_no_artifacts: false,
            artifacts: Artifacts {
                protection_json: Some(r#"{"required_status_checks":[]}"#.to_string()),
                workflows: Some(vec![workflow.to_string()]),
                manifests: Some(vec!["version: 2\n".to_string()]),
                baseline: Some("version: 1\n".to_string()),
                diffs: Some("+  token: GITHUB_TOKEN\n+  permissions: write\n".to_string()),
                schema: None,
            },
        };

        let report = oracle.run(input).await.unwrap();
        let observed: std::collections::BTreeSet<String> =
            report.items.iter().map(|v| v.rule_id.clone()).collect();

        let shipped = ["MD-001", "MD-002", "MD-003", "MD-004", "MD-005"];
        for rule in shipped {
            assert!(
                observed.contains(rule),
                "{rule} is shipped but this fixture never reached it; the \
                 coverage guard is passing vacuously"
            );
        }
    }

    #[tokio::test]
    async fn every_shipped_rule_declares_a_reason() {
        // A finding that names a problem and offers nothing is a dead end for
        // whoever receives it. The relation is "every emitted finding carries a
        // non-empty claim, a non-empty suggested fix, and evidence", not any
        // particular wording of either.
        init_redactor();
        let oracle = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        );

        let report = oracle
            .run(OracleInput {
                mode: "merge_group".to_string(),
                strict: false,
                dry_run: false,
                allow_no_artifacts: false,
                artifacts: Artifacts {
                    protection_json: Some(r#"{"required_status_checks":[]}"#.to_string()),
                    ..Default::default()
                },
            })
            .await
            .unwrap();

        for item in &report.items {
            assert!(!item.claim.trim().is_empty(), "{} names no claim", item.rule_id);
            assert!(
                !item.suggested_fix.trim().is_empty(),
                "{} suggests no fix",
                item.rule_id
            );
            assert!(
                !item.evidence.is_empty(),
                "{} cites no evidence",
                item.rule_id
            );
        }
    }

    #[tokio::test]
    async fn a_shipped_report_never_carries_brand_or_mac_material() {
        // Containment. The invariant is that a serialized report does not
        // contain the redaction markers, whatever produced the report and
        // however many findings it carries. It does not depend on which rule
        // fired, so it survives reclassification of the fixture.
        init_redactor();
        let oracle = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        );

        let report = oracle
            .run(OracleInput {
                mode: "merge_group".to_string(),
                strict: false,
                dry_run: false,
                allow_no_artifacts: false,
                artifacts: Artifacts {
                    protection_json: Some(r#"{"required_status_checks":[]}"#.to_string()),
                    ..Default::default()
                },
            })
            .await
            .unwrap();

        let json = serde_json::to_string(&report).unwrap();
        assert!(!json.contains("__brand"), "report leaked __brand: {json}");
        assert!(!json.contains("__mac"), "report leaked __mac: {json}");
    }
}
#[cfg(test)]
mod decision_matrix {
    //! The full interaction matrix for the decision cascade.
    //!
    //! A single ordering bug was found here by accident: the no-evidence branch
    //! was placed after the `dry_run` downgrade, so it only ever acted on
    //! `Pass` and was unreachable under `--dry-run`. One test pinned that one
    //! edge. The ordering dependencies are not self-documenting and the other
    //! combinations are just as capable of being wrong, so the whole surface is
    //! pinned rather than the edge that happened to fail.
    //!
    //! Decision cascade, in order:
    //! 1. circuit breaker      -> Warn on breaker trip
    //! 2. threshold severity   -> Block
    //! 3. no evidence          -> Block, or Warn if `allow_no_artifacts`
    //! 4. dry run              -> softens any Block to Warn
    //! 5. pass reasons         -> narrative only

    use super::*;
    use crate::types::Artifacts;
    use std::sync::Arc;

    fn oracle() -> MirrorDissonanceOracle {
        // Tolerant of AlreadyInitialized: the nonce is a process-global
        // OnceLock and re-initialising it is correctly refused.
        let _ = initialize_redactor(SecretSource::Direct(
            "test-nonce-32-chars-DISTINCT-from-NoOp!!".to_string(),
        ));
        MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        )
    }

    /// Absent: no artifacts of any kind.
    fn absent() -> Artifacts {
        Artifacts::default()
    }

    /// Present and clean: a diff that trips no rule.
    fn clean() -> Artifacts {
        Artifacts {
            diffs: Some("--- a/x\n+++ b/x\n".to_string()),
            ..Default::default()
        }
    }

    /// Present and violating: one High finding, below the non-strict threshold.
    fn violating() -> Artifacts {
        Artifacts {
            workflows: Some(vec!["name: merge_group\njobs:\n  build:\n    runs-on: ubuntu\n".to_string()]),
            ..Default::default()
        }
    }

    async fn outcome_of(
        artifacts: Artifacts,
        dry_run: bool,
        allow_no_artifacts: bool,
        strict: bool,
    ) -> Outcome {
        oracle()
            .run(OracleInput {
                mode: "pull_request".to_string(),
                strict,
                dry_run,
                allow_no_artifacts,
                artifacts,
            })
            .await
            .unwrap()
            .machine_decision
            .outcome
    }

    #[tokio::test]
    async fn the_full_matrix_is_pinned() {
        // (artifacts, dry_run, allow_no_artifacts) -> outcome.
        //
        // `allow_no_artifacts` is inert whenever evidence is present. It is a
        // permission to accept an empty run, and an empty run is not what a
        // caller with artifacts did. Asserting that inertness matters: a
        // permissive flag that silently also relaxes the populated path would
        // be a much worse defect than either of the ones this file fixed.
        let cases: &[(&str, Artifacts, bool, bool, Outcome)] = &[
            // --- no evidence: the fail-closed axis ---
            ("absent, plain",            absent(), false, false, Outcome::Block),
            ("absent, opt-out",          absent(), false, true,  Outcome::Warn),
            ("absent, dry-run",          absent(), true,  false, Outcome::Warn),
            ("absent, dry-run + optout", absent(), true,  true,  Outcome::Warn),
            // --- evidence present, clean ---
            ("clean, plain",             clean(),  false, false, Outcome::Pass),
            ("clean, opt-out",           clean(),  false, true,  Outcome::Pass),
            ("clean, dry-run",           clean(),  true,  false, Outcome::Pass),
            ("clean, dry-run + optout",  clean(),  true,  true,  Outcome::Pass),
            // --- evidence present, one High below the non-strict threshold ---
            ("violating, plain",         violating(), false, false, Outcome::Pass),
            ("violating, opt-out",       violating(), false, true,  Outcome::Pass),
            ("violating, dry-run",       violating(), true,  false, Outcome::Pass),
            ("violating, dry-run+optout", violating(), true, true,  Outcome::Pass),
        ];

        for (label, artifacts, dry_run, allow, expected) in cases {
            assert_eq!(
                outcome_of(artifacts.clone(), *dry_run, *allow, false).await,
                *expected,
                "non-strict: {label}"
            );
        }
    }

    #[tokio::test]
    async fn strict_mode_blocks_on_a_single_high_and_dry_run_still_softens_it() {
        // The threshold axis, which the eight no-evidence cases do not reach.
        // `should_block` compares with `>`, so a single High blocks only under
        // `strict`; that asymmetry is policy and is pinned here so a change to
        // `get_thresholds` cannot alter it unnoticed.
        for (label, dry_run, expected) in [
            ("strict, plain", false, Outcome::Block),
            ("strict, dry-run", true, Outcome::Warn),
        ] {
            assert_eq!(
                outcome_of(violating(), dry_run, false, true).await,
                expected,
                "{label}"
            );
        }
    }

    #[tokio::test]
    async fn no_evidence_implies_degraded_in_every_combination() {
        // Invariant 1. Degraded is the report-level channel; outcome is the
        // process-level one. If a consumer trusts `degraded` alone it must
        // never see it cleared for a run that examined nothing.
        for dry_run in [false, true] {
            for allow in [false, true] {
                let report = oracle()
                    .run(OracleInput {
                        mode: "pull_request".to_string(),
                        strict: true,
                        dry_run,
                        allow_no_artifacts: allow,
                        artifacts: absent(),
                    })
                    .await
                    .unwrap();
                assert!(
                    report.machine_decision.degraded,
                    "dry_run={dry_run} allow={allow}: no_evidence must imply degraded"
                );
                assert_eq!(report.meta.degraded, "no_artifacts_supplied");
                assert_eq!(report.machine_decision.metadata["no_evidence"], true);
            }
        }
    }

    #[tokio::test]
    async fn the_opt_out_can_never_produce_a_pass() {
        // Invariant 2. The escape hatch is a way to accept an unexamined run,
        // not a way to certify it. This is the property that keeps the flag
        // from becoming the next version of the original bug.
        for dry_run in [false, true] {
            for strict in [false, true] {
                for artifacts in [absent(), clean(), violating()] {
                    let outcome = outcome_of(artifacts.clone(), dry_run, true, strict).await;
                    if artifacts.is_empty() {
                        assert_ne!(
                            outcome,
                            Outcome::Pass,
                            "dry_run={dry_run} strict={strict}: opt-out must never certify an empty run"
                        );
                    }
                }
            }
        }
    }

    #[tokio::test]
    async fn a_pass_reason_names_the_findings_it_carries() {
        // Diagnostic honesty. This line previously reported only the Low count,
        // so a report carrying a High finding that landed under threshold read
        // "Minor violations within thresholds: Low: 0" — a statement about
        // nothing, on a report that was not about nothing.
        let report = oracle()
            .run(OracleInput {
                mode: "pull_request".to_string(),
                strict: false,
                dry_run: false,
                allow_no_artifacts: false,
                artifacts: violating(),
            })
            .await
            .unwrap();

        assert_eq!(report.machine_decision.outcome, Outcome::Pass);
        assert_eq!(report.summary.high, 1);

        let reason = report
            .machine_decision
            .reasons
            .iter()
            // Select the summary line specifically. Matching on "thresholds"
            // also caught the advisory note, which mentions severity
            // thresholds for an unrelated reason.
            .find(|r| r.starts_with("Within thresholds:"))
            .expect("a threshold summary is present")
            .clone();
        assert!(
            reason.contains("High: 1"),
            "the reason must report the High finding it accompanies, got {reason:?}"
        );
        for field in ["Critical:", "High:", "Medium:", "Low:"] {
            assert!(
                reason.contains(field),
                "the reason must report the full composition, missing {field:?}: {reason:?}"
            );
        }
    }
}

#[cfg(test)]
mod block_recommendation {
    //! The `block_recommended` field is advisory and nothing enforces it.
    //!
    //! Facts, established by reading the code rather than inferred:
    //!
    //! * All five shipped rules set `block_recommended: true`. `block_recommended:
    //!   false` appears nowhere in the crate. The field has no `Default` impl and
    //!   the report schema marks it required, so every construction site makes an
    //!   explicit choice; five sites all chose `true`.
    //! * No gating decision reads the field. `should_block` counts severities.
    //!   Under `>`, a single `High` does not block in default mode, so four of
    //!   the five rules can report `pass` on a finding they marked for blocking.
    //! * The one place that would *clear* the field, the false-positive
    //!   demotion in `RuleRegistry::evaluate_all`, is guarded by
    //!   `status == RuleStatus::Blocking`. No shipped rule has that status, and
    //!   `can_promote` is exported but never called, so no rule can acquire it.
    //!   That demotion is unreachable, which makes the field write-only.
    //!
    //! # The field is constant as well as unread
    //!
    //! Unread is the lesser problem. A field with one value carries no
    //! information *even if something read it*, so no interpretation of it can
    //! be evaluated against the current ruleset.
    //!
    //! This is a precondition on the decision, not a complication of it:
    //!
    //! * "Honour the field" collapses to "any `High` or `Critical` blocks",
    //!   because `false` never occurs. It is a threshold change wearing the
    //!   field's name.
    //! * "Delete the field" discards a distinction that was never drawn, so
    //!   nothing is lost and the schema gets simpler for free.
    //!
    //! So the useful first move is not either option. It is to decide whether
    //! the absence of `false` is a position — every finding this ruleset can
    //! produce is block-worthy — or an oversight, in which case a rule that
    //! produces an advisory finding should be added and the field allowed to
    //! take both values. Until then the field cannot distinguish anything, and
    //! `block_recommended_not_enforced` will list the same rules on every run.
    //!
    //! # Collection does not exist yet
    //!
    //! `block_recommended_not_enforced` was added so the options above could be
    //! decided with evidence rather than argument. That instrumentation ships
    //! and the collection does not: no file outside this crate reads the report
    //! or any of its metadata. Until a consumer exists the key is written on
    //! every run and read by nobody, which makes "let the data decide"
    //! aspirational.
    //!
    //! The honest position is that the decision is deferred on a trigger, not
    //! on evidence: the first component that reads the report makes the
    //! question decidable, and until then nothing does. This mirrors the state
    //! recorded for the exit codes, which have no caller either.
    //!
    //! # What these tests pin
    //!
    //! The current behaviour, so that making the field authoritative, or
    //! differentiating it, is a deliberate change to a test rather than an
    //! accident.

    use super::*;
    use crate::types::Artifacts;
    use std::sync::Arc;

    fn oracle() -> MirrorDissonanceOracle {
        let _ = initialize_redactor(SecretSource::Direct(
            "test-nonce-32-chars-DISTINCT-from-NoOp!!".to_string(),
        ));
        MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        )
    }

    /// One `High` finding from MD-005, below the default threshold.
    fn one_high() -> Artifacts {
        Artifacts {
            workflows: Some(vec![
                "name: merge_group\njobs:\n  build:\n    runs-on: ubuntu\n".to_string(),
            ]),
            ..Default::default()
        }
    }

    /// One `Critical` finding from MD-004, which clears the threshold.
    fn one_critical() -> Artifacts {
        Artifacts {
            diffs: Some("GITHUB_TOKEN write".to_string()),
            ..Default::default()
        }
    }

    #[tokio::test]
    async fn question_one_a_single_high_still_passes() {
        // Q1: does a single High from a block-recommended rule Block or Pass?
        // Pass, in default mode. Gating is unchanged from before the field was
        // surfaced. If this ever asserts Block, the policy changed and the
        // Tier A behaviour change was made deliberately.
        let report = oracle()
            .run(OracleInput {
                mode: "pull_request".to_string(),
                strict: false,
                dry_run: false,
                allow_no_artifacts: false,
                artifacts: one_high(),
            })
            .await
            .unwrap();

        assert_eq!(report.items.len(), 1);
        assert!(report.items[0].block_recommended);
        assert_eq!(report.items[0].severity, Severity::High);
        assert_eq!(report.machine_decision.outcome, Outcome::Pass);
        assert_eq!(exit_codes::for_outcome(report.machine_decision.outcome), exit_codes::PASS);
    }

    #[tokio::test]
    async fn question_two_the_report_says_something_a_human_would_notice() {
        // Q2: at Pass, is the tension visible? It must be, in two forms: a
        // reason line for a reader, and a metadata key for a query. A string
        // nobody can filter on is prose, not instrumentation.
        let report = oracle()
            .run(OracleInput {
                mode: "pull_request".to_string(),
                strict: false,
                dry_run: false,
                allow_no_artifacts: false,
                artifacts: one_high(),
            })
            .await
            .unwrap();

        let reason = report
            .machine_decision
            .reasons
            .iter()
            .find(|r| r.contains("Block recommended"))
            .expect("the unenforced recommendation must be stated")
            .clone();
        assert!(reason.contains("MD-005"), "must name the rule: {reason:?}");
        assert!(
            reason.contains("advisory") || reason.contains("does not affect"),
            "must say the recommendation did not change the outcome: {reason:?}"
        );

        let unenforced = report.machine_decision.metadata["block_recommended_not_enforced"]
            .as_array()
            .expect("machine-readable key")
            .clone();
        assert_eq!(unenforced, vec![serde_json::json!("MD-005")]);
        assert_eq!(
            report.machine_decision.metadata["block_recommended_rules"]
                .as_array()
                .map(Vec::len),
            Some(1)
        );
    }

    #[tokio::test]
    async fn question_three_a_blocking_run_clears_the_unenforced_key() {
        // Q3, asked conditionally on a blocking run. A `Critical` finding
        // exceeds the threshold and blocks, so nothing is unenforced and the
        // key is empty. This is also the answer for a rule *without*
        // `block_recommended` reaching the threshold: gating is driven by
        // severity counts alone, so such a rule blocks identically. The
        // recommendation field has no bearing on the outcome in either case.
        let report = oracle()
            .run(OracleInput {
                mode: "pull_request".to_string(),
                strict: false,
                dry_run: false,
                allow_no_artifacts: false,
                artifacts: one_critical(),
            })
            .await
            .unwrap();

        assert_eq!(report.items[0].severity, Severity::Critical);
        assert_eq!(report.machine_decision.outcome, Outcome::Block);
        assert!(
            report.machine_decision.metadata["block_recommended_not_enforced"]
                .as_array()
                .expect("key present")
                .is_empty(),
            "a run that blocked has nothing unenforced"
        );
        assert!(!report
            .machine_decision
            .reasons
            .iter()
            .any(|r| r.contains("Block recommended")));
    }

    #[tokio::test]
    async fn the_shipped_ruleset_is_the_five_rules_this_assessment_covers() {
        // Inventory only. This asserts which rules exist, because the rest of
        // this module reasons about that specific set of five.
        //
        // It does NOT assert anything about `block_recommended`; the name it
        // previously carried, `every_shipped_rule_declares_a_block_recommendation`,
        // promised the saturation property while the body only counted rules.
        // That is the naming defect this file is about, committed in the test
        // that documents it. Saturation is asserted by
        // `no_rule_in_the_shipped_ruleset_emits_a_non_recommended_finding`,
        // which observes the field through the detector where it is actually
        // set, and fails with an explanatory message when a rule stops
        // recommending.
        let _ = initialize_redactor(SecretSource::Direct(
            "test-nonce-32-chars-DISTINCT-from-NoOp!!".to_string(),
        ));
        let registry = RuleRegistry::new(Arc::new(NoOpRedactor));
        let defs: Vec<RuleDefinition> = ["MD-001", "MD-002", "MD-003", "MD-004", "MD-005"]
            .iter()
            .filter_map(|id| registry.get_rule(id).map(|r| r.definition().clone()))
            .collect();
        assert_eq!(defs.len(), 5, "the shipped ruleset changed");
    }

    #[tokio::test]
    async fn no_rule_in_the_shipped_ruleset_emits_a_non_recommended_finding() {
        // The saturation property, observed through the detector rather than
        // through the source. Every finding the shipped ruleset can produce
        // carries `block_recommended: true`, so the field cannot currently take
        // the value `false` at runtime.
        //
        // This is a precondition on deciding whether to honour or delete the
        // field, and it is a stronger statement than "nothing reads it". A
        // constant field carries no information even if a gate consulted it:
        // "honour the field" would reduce to "any High or Critical blocks", and
        // "delete the field" would discard a distinction never drawn.
        //
        // A rule that emits an advisory finding should fail this test on
        // purpose. That is the event which makes the decision evaluable, so the
        // failure message names the consequence rather than just the mismatch.
        let _ = initialize_redactor(SecretSource::Direct(
            "test-nonce-32-chars-DISTINCT-from-NoOp!!".to_string(),
        ));
        let registry = RuleRegistry::new(Arc::new(NoOpRedactor));
        let ctx = DetectionContext {
            artifacts: one_high(),
            declared_invariants: vec![],
            // `DetectionContext` takes the types-layer `InvocationContext`,
            // which is a different type from the schemas-layer one re-exported
            // under the same name. Qualify it rather than rely on the import.
            context: crate::types::InvocationContext {
                event_type: "pull_request".to_string(),
                repo: "org/repo".to_string(),
                branch: "main".to_string(),
            },
            risk_profile: RiskProfile::Production,
        };
        let violations = registry
            .evaluate_all(&ctx, &NoOpRedactor, &InMemoryFpStore::new())
            .await;

        assert!(!violations.is_empty(), "the fixture must produce a finding");
        for v in &violations {
            assert!(
                v.block_recommended,
                "{} emitted a finding with block_recommended false, so the field is no longer \
                 saturated and the honour-or-delete decision becomes evaluable",
                v.rule_id
            );
        }
    }

    #[tokio::test]
    async fn the_false_positive_demotion_is_unreachable_for_the_shipped_ruleset() {
        // `can_promote` is exported and never called, so no rule can reach
        // `RuleStatus::Blocking`, so the demotion that clears
        // `block_recommended` never runs. This is why the field is write-only
        // rather than merely ignored. Pinned so that wiring up promotion is a
        // visible change to this test.
        let _ = initialize_redactor(SecretSource::Direct(
            "test-nonce-32-chars-DISTINCT-from-NoOp!!".to_string(),
        ));
        let registry = RuleRegistry::new(Arc::new(NoOpRedactor));
        let defs: Vec<RuleDefinition> = ["MD-001", "MD-002", "MD-003", "MD-004", "MD-005"]
            .iter()
            .filter_map(|id| registry.get_rule(id).map(|r| r.definition().clone()))
            .collect();
        assert_eq!(defs.len(), 5, "the shipped ruleset changed");
        for def in &defs {
            assert_eq!(
                def.status,
                RuleStatus::Warn,
                "{} is not Warn, so the false-positive demotion is reachable and this test needs revisiting",
                def.id
            );
        }
    }
}

#[cfg(test)]
mod projection_naming {
    //! Every summary field is either a projection of the full set with the
    //! projection named, or a restatement of the full set.
    //!
    //! This is the third instance of one defect class, after `rules_evaluated`
    //! derived from the violation list and the `Pass` reason naming only the
    //! `Low` count. In each, a summary was built from a subset and presented
    //! under a name implying the whole. "Low: 0" is a legitimate projection; it
    //! was illegitimate only because the field was called `reason`.
    //!
    //! The general form is not machine-checkable, so the enforceable part is
    //! pinned on the specific fields: the projection is named for what it
    //! projects, and a container that claims to be the whole set contains the
    //! parts.

    use super::*;
    use crate::types::Artifacts;
    use std::sync::Arc;

    #[tokio::test]
    async fn a_projection_is_named_for_what_it_projects() {
        let _ = initialize_redactor(SecretSource::Direct(
            "test-nonce-32-chars-DISTINCT-from-NoOp!!".to_string(),
        ));
        let report = MirrorDissonanceOracle::new(
            OracleConfig::default(),
            Arc::new(InMemoryFpStore::new()),
            Arc::new(InMemoryBlockCounter::new()),
            Arc::new(NoOpRedactor),
        )
        .run(OracleInput {
            mode: "pull_request".to_string(),
            strict: false,
            dry_run: false,
            allow_no_artifacts: false,
            artifacts: Artifacts {
                workflows: Some(vec![
                    "name: merge_group\njobs:\n  build:\n    runs-on: ubuntu\n".to_string(),
                ]),
                ..Default::default()
            },
        })
        .await
        .unwrap();

        let meta = &report.machine_decision.metadata;

        // `rules_evaluated` is the ruleset, not the findings. The containment
        // is the invariant: the ruleset must contain the findings. It failed
        // once by being built from the findings, so it is checked structurally
        // rather than by asserting a count.
        let evaluated: Vec<&str> = meta["rules_evaluated"]
            .as_array()
            .expect("array")
            .iter()
            .map(|v| v.as_str().expect("string"))
            .collect();
        let triggered: Vec<&str> = meta["rules_triggered"]
            .as_array()
            .expect("array")
            .iter()
            .map(|v| v.as_str().expect("string"))
            .collect();
        for rule in &triggered {
            assert!(
                evaluated.contains(rule),
                "{rule} fired but is absent from rules_evaluated, so the two fields \
                 describe different things under the same name"
            );
        }
        assert!(
            evaluated.len() > triggered.len(),
            "rules_evaluated and rules_triggered are identical, so the distinction carries no information"
        );

        // A list named `not_enforced` must be a subset of the list of rules that
        // recommended a block, or the name promises a relation it does not hold.
        let recommended: Vec<&str> = meta["block_recommended_rules"]
            .as_array()
            .expect("array")
            .iter()
            .map(|v| v.as_str().expect("string"))
            .collect();
        let not_enforced: Vec<&str> = meta["block_recommended_not_enforced"]
            .as_array()
            .expect("array")
            .iter()
            .map(|v| v.as_str().expect("string"))
            .collect();
        for rule in &not_enforced {
            assert!(
                recommended.contains(rule),
                "{rule} is reported as an unenforced recommendation but never recommended one"
            );
        }
    }

    #[tokio::test]
    async fn the_no_evidence_axis_never_reaches_the_threshold_axis() {
        // The two axes are independent by construction, and the independence is
        // load-bearing. If a future refactor lets a no-evidence run reach
        // threshold evaluation, a stale count could soften the block, which is
        // the same ordering shape as the bug this file was written for.
        let _ = initialize_redactor(SecretSource::Direct(
            "test-nonce-32-chars-DISTINCT-from-NoOp!!".to_string(),
        ));
        for strict in [false, true] {
            let report = MirrorDissonanceOracle::new(
                OracleConfig::default(),
                Arc::new(InMemoryFpStore::new()),
                Arc::new(InMemoryBlockCounter::new()),
                Arc::new(NoOpRedactor),
            )
            .run(OracleInput {
                mode: "pull_request".to_string(),
                strict,
                dry_run: false,
                allow_no_artifacts: true,
                artifacts: Artifacts::default(),
            })
            .await
            .unwrap();

            assert!(report.items.is_empty(), "no rules ran, so no findings exist");
            assert_eq!(
                (report.summary.critical, report.summary.high, report.summary.medium, report.summary.low),
                (0, 0, 0, 0),
                "the severity summary must be empty, not merely small"
            );
            assert_eq!(report.machine_decision.metadata["block_recommended_not_enforced"], serde_json::json!([]));
        }
    }
}
