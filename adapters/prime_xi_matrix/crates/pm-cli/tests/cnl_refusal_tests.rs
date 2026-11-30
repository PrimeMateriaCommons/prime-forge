//! CNL refusal integration tests.
//!
//! These tests are the Rust half of the A0 public-path command from the
//! Browser Agent Architecture Review:
//!
//!   `python3 artifacts/phase_mirror_agent_roadmap.py --check-public-path &&
//!    cargo test --test cnl_refusal_tests`
//!
//! They verify three properties an external party must be able to check
//! without authentication or a running server:
//!
//! 1. **Total function compilation** — every raw CNL line produces either a
//!    `Compiled` (Packet) or a `Diagnostics` (refusal). There is no third
//!    outcome and no partial state.
//!
//! 2. **Lexicon parsing** — a token absent from the closed anchor table is
//!    refused as `PM_1_UnindexedToken`. An expansive token is refused as
//!    `L0_08_PrimeOneForbidden`. Neither is hashed, neither is guessed.
//!
//! 3. **Named gate refusal** — specific inputs produce specific codes in a
//!    specific order, and a lawful input produces a name with exact metrics.

use pm_core::{
    Diagnostics, DialogueFrame, Verdict,
    lexicon::{Lexicon, normalise},
    parser, run,
};

fn lexicon() -> &'static Lexicon {
    Lexicon::embedded()
}

// --- 1. Total function compilation ---

fn compile_result(raw: &str) -> Result<parser::Compiled, Diagnostics> {
    parser::compile(raw, Some(&DialogueFrame::new()), lexicon())
}

/// A lawful line must produce a Packet, not a refusal.
#[test]
fn lawful_input_compiles_to_a_packet() {
    let c = compile_result("deploy web-service \"api\"").expect("lawful line must compile");
    assert_eq!(c.packet.spec.operator, pm_core::packet::Operator::Deploy);
    assert_eq!(c.packet.spec.targets.len(), 1);
    assert_eq!(c.packet.spec.targets[0].sector, "web-service");
    assert_eq!(c.packet.spec.targets[0].name, "api");
    assert!(!c.retract_mode);
}

/// Every input must produce one of exactly two outcomes: Compiled or Diagnostics.
/// This is the totality of the parse function.
#[test]
fn parse_is_total_over_a_token_sweep() {
    let inputs = [
        "",
        "   ",
        "deploy",
        "deploy web-service",
        "deploy web-service \"api\"",
        "deploy web-service \"api\" replicas 3",
        "deploy cluster \"a\" cluster \"b\" replicas 1",
        "scale web-service \"api\" replicas 5",
        "destroy web-service \"api\"",
        "revoke",
        "cancel",
        "deploy databse \"api\"",
        "deploy all cluster \"api\"",
        "deploy frobnicated gizmo",
        "xyzzy",
        "deploy web-service \"a\" database \"b\" cluster \"c\"",
        "deploy web-service \"api\" replicas 99",
        "deploy the frobnicated gizmo",
        "please deploy web-service \"api\"",
        "deploy web-service \"api\" destroy",
        "*",
        "deploy web-service \"\"",
        "@#$",
    ];

    for input in &inputs {
        let result = compile_result(input);
        // Total: every input yields either Ok(Compiled) or Err(Diagnostics).
        // No panic, no None, no partial state.
        match &result {
            Ok(c) => {
                // A compiled packet must carry a valid operator and source text.
                let _ = c.packet.spec.operator;
                // A non-blank input that compiles must have carried its text
                // through. The previous form of this assertion,
                // `!text.is_empty() || input.trim().is_empty() == false`, was
                // true for every possible value of `text` and so checked
                // nothing; this one can fail.
                if !input.trim().is_empty() {
                    assert_eq!(
                        c.packet.source.text.trim(),
                        input.trim(),
                        "compiled packet lost the source text for '{input}'"
                    );
                }
            }
            Err(d) => {
                // A refusal must carry at least one diagnostic with a code.
                assert!(!d.is_empty(), "refusal for '{input}' has no diagnostics");
                for diag in &d.0 {
                    assert!(!diag.code.is_empty(), "diagnostic has empty code for '{input}'");
                }
            }
        }
    }
}

/// A refused line must not produce a name. Only the transducer can name, and it
/// must only name a packet that passed every gate.
#[test]
fn refusal_never_names() {
    let lawful = parser::compile("deploy web-service \"api\"", None, lexicon())
        .expect("lawful line must compile")
        .packet;
    let v = run(&lawful, &mut DialogueFrame::new());
    assert!(v.is_named(), "lawful input must be named");

    for bad_text in [
        "deploy frobnicated gizmo",
        "deploy all cluster \"api\"",
        "deploy cluster \"a\" cluster \"b\" replicas 1",
        "xyzzy",
    ] {
        let p = pm_core::packet::ClaimPacket {
            spec: pm_core::packet::Spec {
                operator: pm_core::packet::Operator::Deploy,
                targets: vec![],
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: pm_core::packet::Source {
                text: bad_text.to_string(),
                frame: None,
            },
        };
        let v = run(&p, &mut DialogueFrame::new());
        assert!(!v.is_named(), "'{bad_text}' must not be named");
    }
}

// --- 2. Lexicon parsing ---

/// A token absent from the closed lexicon is refused as PM_1_UnindexedToken.
#[test]
fn unindexed_token_is_refused_not_hashed() {
    let d = compile_result("deploy frobnicated gizmo").unwrap_err();
    assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);
    assert!(d.first().unwrap().detail.contains("frobnicated"));
}

/// An unindexed token in a parameter slot is also refused.
#[test]
fn unindexed_token_in_parameter_slot_is_refused() {
    let d = compile_result("deploy web-service \"api\" replicas six").unwrap_err();
    assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);
    assert!(d.first().unwrap().detail.contains("six"));
}

/// An empty quoted name is an unindexed token, not a missing argument.
#[test]
fn empty_quoted_name_is_unindexed() {
    let d = compile_result("deploy web-service \"\"").unwrap_err();
    assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);
}

/// Every expansive token (Ap(1)) is refused with L0_08, not by hash.
#[test]
fn every_expansive_token_is_refused_by_identity() {
    let lexicon = Lexicon::embedded();
    let expansive = lexicon.of_class(pm_core::lexicon::Class::Expansive);
    assert!(!expansive.is_empty(), "the lexicon must declare expansive tokens");
    for anchor in &expansive {
        let line = format!("deploy cluster \"api\" {} replicas 3", anchor.token);
        let d = compile_result(&line).unwrap_err();
        assert!(
            d.codes().contains(&"L0_08_PrimeOneForbidden"),
            "expansive token '{}' must be refused with L0_08, got: {}",
            anchor.token,
            d
        );
        assert_eq!(anchor.prime, 1, "expansive token '{}' must map to Ap(1)", anchor.token);
    }
}

/// The suggestion engine offers candidates for an unindexed token but does not
/// execute. A suggestion is not a substitute for a correct line.
#[test]
fn suggestion_is_not_execution() {
    let lexicon = Lexicon::embedded();
    let d = compile_result("deploy databse \"api\"").unwrap_err();
    assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);
    let suggestions = pm_core::suggest::suggest(lexicon, "databse", None, None);
    assert!(
        !suggestions.is_empty(),
        "suggestions should be available for a near-miss"
    );
    assert!(
        suggestions.iter().any(|s| s.token == "database"),
        "the suggestion must include the nearest indexed token"
    );
    // But the suggestion is not accepted as a token.
    let still_bad = compile_result("deploy databse \"api\"");
    assert!(still_bad.is_err(), "the suggestion must not auto-correct the input");
}

/// The lexicon's body-sha256 must match its embedded source at runtime.
#[test]
fn embedded_lexicon_hash_is_self_consistent() {
    let l = Lexicon::embedded();
    assert_eq!(
        l.declared_sha256, l.actual_sha256,
        "declared hash must match computed hash"
    );
    assert_eq!(l.declared_sha256.len(), 64, "hash must be 64 hex characters");
}

/// A tampered lexicon source is refused at parse time, not silently accepted.
#[test]
fn tampered_lexicon_is_refused() {
    // The embedded lexicon passed its hash check (verified above). A parse of
    // a source with a wrong hash must fail.
    let body = "deploy\t2\tverb.construct\tx\n";
    let src = format!(
        "# body-sha256: 0000000000000000000000000000000000000000000000000000000000000000\n\n{}",
        body
    );
    let err = Lexicon::parse(&src).unwrap_err();
    assert_eq!(err.code, "PM_10_LexiconIntegrity");
    assert!(err.detail.contains("body-sha256 mismatch"), "{}", err.detail);
}

// --- 3. Named gate refusal ---

/// The exact refusal code for a repeated prime in one rank is L0_11.
///
/// Driven through `run`, not `compile`. L0 codes are verdicts of the transducer,
/// not refusals of the parser: this line parses cleanly into two same-rank
/// targets and is refused afterwards, when the Successor Predicate is checked on
/// the order the user actually wrote. Routing it through `compile` would be
/// testing the wrong layer, and would have been green for the wrong reason.
#[test]
fn repeated_prime_in_one_rank_refuses_with_l0_11() {
    let c = compile_result("deploy cluster \"a\" cluster \"b\" replicas 1")
        .expect("two same-rank targets parse; the refusal is a transducer verdict");
    let v = run(&c.packet, &mut DialogueFrame::new());
    assert!(v.is_stopped(), "{:?}", v);
    assert_eq!(v.diagnostics()[0].code, "L0_11_SuccessorPredicate");
}

/// Out-of-order arguments (replicas before sector) are refused.
#[test]
fn out_of_order_arguments_are_refused() {
    let d = compile_result("replicas 3 deploy web-service \"api\"").unwrap_err();
    assert!(
        d.codes().contains(&"PM_2_UnknownVerb") || d.codes().contains(&"PM_1_UnindexedToken"),
        "the line does not open with a governing verb: {}",
        d
    );
}

/// A revoke with no frame is refused: there is no live stratum to retract.
#[test]
fn revoke_without_frame_is_refused() {
    let lexicon = Lexicon::embedded();
    let d = parser::compile("revoke", None, lexicon).unwrap_err();
    assert!(d.codes().contains(&"PM_8_UnresolvableAnaphor"), "{}", d);
}

/// A named verdict carries exact rationals, depth, and the operator word.
#[test]
fn named_verdict_carries_exact_metrics() {
    let lexicon = Lexicon::embedded();
    let c = parser::compile("deploy web-service \"api\" replicas 3", None, lexicon).expect("lawful line must compile");
    let v = run(&c.packet, &mut DialogueFrame::new());
    let Verdict::Named { metrics, name, .. } = v else {
        panic!("expected a named verdict, got: {v:?}");
    };
    assert!(name.starts_with("N-"));
    assert_eq!(metrics.gate2_threshold, "999999/1000000");
    assert_eq!(metrics.epsilon_ag, "1/1000000");
    assert!(!metrics.c.is_empty());
    assert!(!metrics.rsc_cube.is_empty());
    assert!(!metrics.multiplicity.is_empty());
    assert_eq!(metrics.depth, 4);
}

/// A halted-silicon or receipt bit is structurally impossible.
#[test]
fn named_and_stopped_both_bind_governance_flags_false() {
    let lexicon = Lexicon::embedded();

    let c = parser::compile("deploy web-service \"api\"", None, lexicon).expect("lawful line must compile");
    let v = run(&c.packet, &mut DialogueFrame::new());
    match &v {
        Verdict::Named {
            halt_silicon,
            is_receipt,
            ..
        } => {
            assert!(!*halt_silicon, "a named verdict must not claim a silicon halt");
            assert!(!*is_receipt, "a named verdict must not claim a receipt");
        }
        Verdict::Stopped {
            halt_silicon,
            is_receipt,
            ..
        } => {
            assert!(!*halt_silicon, "a stopped verdict must not claim a silicon halt");
            assert!(!*is_receipt, "a stopped verdict must not claim a receipt");
        }
    }

    // And on the refusal path:
    let d = parser::compile("deploy frobnicated gizmo", None, lexicon).unwrap_err();
    assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);

    let bad = pm_core::packet::ClaimPacket {
        spec: pm_core::packet::Spec {
            operator: pm_core::packet::Operator::Deploy,
            targets: vec![],
            params: None,
            anaphor: None,
            retracts: None,
        },
        source: pm_core::packet::Source {
            text: "deploy frobnicated gizmo".to_string(),
            frame: None,
        },
    };
    let v = run(&bad, &mut DialogueFrame::new());
    match &v {
        Verdict::Named {
            halt_silicon,
            is_receipt,
            ..
        } => {
            assert!(!*halt_silicon && !*is_receipt, "refusal must not be named");
        }
        Verdict::Stopped {
            halt_silicon,
            is_receipt,
            ..
        } => {
            assert!(!*halt_silicon);
            assert!(!*is_receipt);
        }
    }
}

/// A packet carrying a frontend key is refused by name.
///
/// ADR-PM-AGENT-003 requires this to be a *named* gate, `stopLlmFrontend`,
/// distinct from a generic schema refusal. Before that gate existed the same
/// input was refused as `PM_9_SchemaViolation`, which is a refusal with no name:
/// a caller could not tell "you sent a prompt" from "you sent a typo". The
/// schema still refuses the key structurally — the gate only decides which code
/// the refusal reports.
#[test]
fn a_frontend_key_is_refused_by_name() {
    for key in ["prompt", "messages", "system", "instructions"] {
        let raw = format!(
            r#"{{"spec":{{"operator":"deploy"}},"source":{{"text":"deploy web-service \"api\""}},"{key}":"hello"}}"#
        );
        let err = pm_core::packet::parse_untrusted(&raw).unwrap_err();
        assert_eq!(
            err.code, "PM_15_LlmFrontend",
            "key '{key}' must be refused as the LLM frontend gate"
        );
        assert_eq!(
            err.subject.as_deref(),
            Some(key),
            "the refusal must name the offending key"
        );
    }
}

/// Declared model authorship is a different defect from a frontend key, and gets
/// its own name. ADR-PM-AGENT-003 keeps `stopLlmPath` and `stopLlmFrontend`
/// separate; a packet carrying both is refused for the frontend, which is the
/// wider defect.
#[test]
fn a_model_authorship_key_is_refused_by_name() {
    let raw = r#"{"spec":{"operator":"deploy"},"source":{"text":"deploy web-service \"api\""},"authored_by_llm":true}"#;
    let err = pm_core::packet::parse_untrusted(raw).unwrap_err();
    assert_eq!(err.code, "PM_16_LlmPath");
}

/// A packet with both is refused for the frontend, because a model was addressed.
#[test]
fn a_packet_carrying_both_llm_defects_reports_the_frontend() {
    let raw = r#"{"spec":{"operator":"deploy"},"source":{"text":"deploy web-service \"api\""},"prompt":"hi","authored_by_llm":true}"#;
    let err = pm_core::packet::parse_untrusted(raw).unwrap_err();
    assert_eq!(err.code, "PM_15_LlmFrontend");
}

/// An unknown key that is neither a frontend nor a path key is still a generic
/// schema refusal. The named gates must not swallow every unknown key, or they
/// would report a typo as a governance violation.
#[test]
fn an_unknown_non_llm_key_is_still_a_plain_schema_refusal() {
    let raw = r#"{"spec":{"operator":"deploy"},"source":{"text":"deploy web-service \"api\""},"extr":1}"#;
    let err = pm_core::packet::parse_untrusted(raw).unwrap_err();
    assert_eq!(err.code, "PM_9_SchemaViolation");
}

/// Normalisation is case-folding and whitespace-splitting; it never invents tokens.
#[test]
fn normalisation_is_total_and_deterministic() {
    let result = normalise("Deploy  web-service,").expect("normalise must succeed");
    assert_eq!(result, vec!["deploy", "web-service"]);
    let result2 = normalise("  DEPLOY\tcluster.\n").expect("normalise must succeed");
    assert_eq!(result2, vec!["deploy", "cluster"]);
    // Over-length input is refused.
    let long = "a".repeat(pm_core::lexicon::MAX_INPUT_BYTES + 1);
    let err = normalise(&long).unwrap_err();
    assert_eq!(err.code, "PM_12_InputTooLong");
}

/// Every diagnostic code used in the corpus must be a real, published code.
#[test]
fn every_code_in_the_corpus_is_a_published_code() {
    let corpus = include_str!("../../../artifacts/prototype_corpus.txt");
    let lexicon = Lexicon::embedded();
    for raw_line in corpus.lines() {
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let mut parts = line.splitn(3, ' ');
        let exit: i32 = parts.next().unwrap().parse().unwrap();
        let expected_code = parts.next().unwrap().trim().to_string();
        let cnl = parts.next().unwrap().trim().to_string();

        if expected_code == "NONE" {
            let c = parser::compile(&cnl, Some(&DialogueFrame::new()), lexicon)
                .unwrap_or_else(|d| panic!("corpus expects success for '{cnl}' but got: {d}"));
            let _ = c;
        } else {
            // A corpus entry's code is a *verdict* code, and verdicts are
            // produced by the transducer. Parse-stage refusals (PM_*) are
            // raised before that point, so the line is driven through `run` and
            // the resulting Verdict is what carries the code. Routing this
            // through `compile` only is what previously made the L0 entries
            // unreachable to the check that claims to cover the whole corpus.
            let verdict = match parser::compile(&cnl, Some(&DialogueFrame::new()), lexicon) {
                Ok(c) => run(&c.packet, &mut DialogueFrame::new()),
                Err(d) => {
                    let codes = d.codes();
                    assert!(
                        codes.contains(&expected_code.as_str()),
                        "corpus line '{cnl}' expected code '{expected_code}' but the parser refused with: {codes:?}"
                    );
                    continue;
                }
            };
            if verdict.is_named() {
                panic!("corpus expects refusal with code '{expected_code}' for '{cnl}' but it was named");
            }
            let codes: Vec<&str> = verdict.diagnostics().iter().map(|d| d.code.as_str()).collect();
            assert!(
                codes.contains(&expected_code.as_str()),
                "corpus line '{cnl}' expected code '{expected_code}' but the transducer reported: {codes:?}"
            );
        }
        let _ = exit;
    }
}
