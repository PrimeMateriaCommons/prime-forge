//! The civic transducer: `run(Packet) -> Named | Stopped`.
//!
//! This is the seated transducer. It is a total, pure, side-effect-free
//! function. It reads no clock, opens no file, holds no network handle, and
//! starts no process. Everything it produces is a value.
//!
//! Two invariants are structural and are asserted by tests rather than by
//! convention:
//!
//! * `haltSilicon == false` for every reachable verdict. There is no input that
//!   makes this function claim to have halted a device, because it cannot.
//! * `is_receipt == false` for every reachable verdict. A `Named` verdict is a
//!   name, not a receipt. Nothing here authorises an action.
//!
//! The distinction is not pedantic. The prototype pipeline wrote a
//! `WorkflowReceipt` and appended to a JSONL ledger from the same function that
//! parsed the command, so a refused command and a succeeded command were the
//! same kind of event and the ledger recorded both. Here the only outputs are
//! [`Verdict::Named`] and [`Verdict::Stopped`]. Execution is a separate concern
//! with a separate, currently closed gate ([`crate::gated`]).

use serde::{Deserialize, Serialize};

use crate::diagnostics::{Code, Diagnostic, Diagnostics};
use crate::dialogue::DialogueFrame;
use crate::invariants::{self, Metrics};
use crate::lexicon::Lexicon;
use crate::moc::Word;
use crate::packet::ClaimPacket;
use crate::parser::{self, Compiled};
use crate::suggest::{self, Suggestion};

/// The outcome of the transducer. A total function into exactly one of these.
///
/// `Named` carries a [`MetricReport`] of exact rationals and is therefore much
/// larger than `Stopped`. Boxing either side would allocate on every verdict,
/// and a verdict is produced once per process in the civic CLI, so the size
/// difference is left as-is rather than paid for with an allocation.
#[allow(clippy::large_enum_variant)]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "outcome", rename_all = "snake_case")]
pub enum Verdict {
    /// The packet compiled, every gate passed, and a name was assigned.
    Named {
        /// The assigned name. A name, not an authorisation.
        name: String,
        /// The exact metrics the gates decided on.
        metrics: MetricReport,
        /// The identifier of the stratum this verdict produced, when a frame
        /// was supplied.
        #[serde(skip_serializing_if = "Option::is_none")]
        stratum_id: Option<String>,
        /// Always false. Present so a consumer cannot infer it by absence.
        halt_silicon: bool,
        /// Always false. A `Named` verdict is not a receipt.
        is_receipt: bool,
    },
    /// The packet was refused. The only other outcome.
    Stopped {
        /// Every gate that refused, in gate order.
        diagnostics: Vec<Diagnostic>,
        /// Prime-index distance suggestions, when the refusal came from an
        /// unindexed or inadmissible token.
        #[serde(skip_serializing_if = "Vec::is_empty")]
        suggestions: Vec<Suggestion>,
        /// Always false. The transducer cannot halt silicon.
        halt_silicon: bool,
        /// Always false. A refusal produces no receipt.
        is_receipt: bool,
    },
}

impl Verdict {
    /// Structural constant. See the module docs.
    pub fn halt_silicon(&self) -> bool {
        false
    }

    /// Structural constant. See the module docs.
    pub fn is_receipt(&self) -> bool {
        false
    }

    /// True when the packet was named.
    pub fn is_named(&self) -> bool {
        matches!(self, Verdict::Named { .. })
    }

    /// True when the packet was stopped.
    pub fn is_stopped(&self) -> bool {
        matches!(self, Verdict::Stopped { .. })
    }

    /// The assigned name, if any.
    pub fn name(&self) -> Option<&str> {
        match self {
            Verdict::Named { name, .. } => Some(name),
            Verdict::Stopped { .. } => None,
        }
    }

    /// The diagnostics, if stopped.
    pub fn diagnostics(&self) -> &[Diagnostic] {
        match self {
            Verdict::Named { .. } => &[],
            Verdict::Stopped { diagnostics, .. } => diagnostics,
        }
    }

    /// Process exit code. Distinct per refusal class so a caller can branch
    /// without parsing JSON.
    pub fn exit_code(&self) -> i32 {
        match self {
            Verdict::Named { .. } => 0,
            Verdict::Stopped { diagnostics, .. } => {
                let lexical = diagnostics
                    .iter()
                    .any(|d| d.code == "PM_1_UnindexedToken" || d.code == "PM_10_LexiconIntegrity");
                let structural = diagnostics.iter().any(|d| d.code.starts_with("L0_"));
                match (lexical, structural) {
                    (true, _) => 2,
                    (false, true) => 3,
                    (false, false) => 4,
                }
            }
        }
    }
}

/// Exact metrics, rendered for transport. Both decimal renderings are produced
/// by integer arithmetic and are byte-identical on every platform.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MetricReport {
    /// Contraction Bound, exact fraction.
    pub c: String,
    /// Contraction Bound, decimal rendering.
    pub c_decimal: String,
    /// Whether the decimal rendering is exact.
    pub c_decimal_exact: bool,
    /// Resonance Tension cube `r1*r2*r3`, exact fraction. The decision input.
    pub rsc_cube: String,
    /// Resonance Tension, decimal rendering.
    pub rsc_decimal: String,
    /// Whether the rendering is exact. False whenever the cube is not a perfect
    /// cube, which is the usual case.
    pub rsc_decimal_exact: bool,
    /// Multiplicity Functor value `M(word)`, exact fraction.
    pub multiplicity: String,
    /// Nesting depth.
    pub depth: usize,
    /// The operator word, in published notation.
    pub moc_word: String,
    /// Ordered prime-index atom sequence.
    pub atoms: Vec<u64>,
    /// The exact Gate 2 threshold, for reproduction.
    pub gate2_threshold: String,
    /// The exact stability margin `epsilon_ag`.
    pub epsilon_ag: String,
}

impl MetricReport {
    fn from_metrics(m: &Metrics, word: &Word) -> Self {
        MetricReport {
            c: m.c.to_wire_string(),
            c_decimal: m.c_decimal.0.clone(),
            c_decimal_exact: m.c_decimal.1,
            rsc_cube: m.rsc_cube.to_wire_string(),
            rsc_decimal: m.rsc_decimal.0.clone(),
            rsc_decimal_exact: m.rsc_decimal.1,
            multiplicity: m.multiplicity.to_wire_string(),
            depth: m.depth,
            moc_word: word.to_string(),
            atoms: m.atoms.clone(),
            gate2_threshold: invariants::gate2_threshold().to_string(),
            epsilon_ag: crate::rational::Rational64::EPSILON_AG.to_string(),
        }
    }
}

/// The name assigned to a packet that passed every gate.
///
/// Names are deterministic functions of the packet. The same packet always
/// yields the same name, on every platform, in every process. The name is a
/// label, not a capability: it authorises nothing, and the deterministic gate
/// is the only gate.
pub fn assign_name(packet: &ClaimPacket) -> String {
    let mut h = <sha2::Sha256 as sha2::Digest>::new();
    sha2::Digest::update(&mut h, canonical_bytes(packet).as_bytes());
    let d = sha2::Digest::finalize(h);
    format!("N-{}", hex::encode(&d[..8]))
}

/// RFC-8785-style canonical serialisation: keys sorted, no insignificant
/// whitespace. Deterministic across platforms because `serde_json`'s `Map` is a
/// `BTreeMap` here and floats never enter the packet.
pub fn canonical_bytes(packet: &ClaimPacket) -> String {
    let v = serde_json::to_value(packet).expect("ClaimPacket always serialises");
    serde_json::to_string(&v).expect("canonical serialisation of a Value cannot fail")
}

/// Run the transducer over a packet.
///
/// `frame` is threaded in for anaphora and retraction. The frame is mutated
/// only on a `Named` outcome: a revocation neutralises its target and appends a
/// tombstone, and any other verdict pushes the stratum it produced, so a refused
/// packet leaves conversational state untouched.
pub fn run(packet: &ClaimPacket, frame: &mut DialogueFrame) -> Verdict {
    let lexicon = Lexicon::embedded();
    run_with_lexicon(packet, frame, lexicon)
}

/// [`run`], with an explicit lexicon. Exists so tests can exercise a table that
/// is not the embedded one.
pub fn run_with_lexicon(packet: &ClaimPacket, frame: &mut DialogueFrame, lexicon: &Lexicon) -> Verdict {
    if let Err(d) = packet.validate() {
        return stopped(Diagnostics::one(d), Vec::new());
    }

    // Re-parse the source line so the packet's algebra and its provenance text
    // cannot disagree. A packet whose text does not compile to itself is a
    // defect or a forgery, and both are refusals.
    let compiled: Compiled = match parser::compile(&packet.source.text, Some(frame), lexicon) {
        Ok(c) => c,
        Err(d) => {
            let suggestions = suggestions_for(&d, lexicon);
            return stopped(d, suggestions);
        }
    };

    if compiled.packet.spec != packet.spec {
        return stopped(
            Diagnostics::one(Code::PM_9_SchemaViolation.diagnostic(format!(
                "packet spec does not match the compiled form of its own source text; expected {} but the line compiles to {}",
                serde_json::to_string(&packet.spec).unwrap_or_default(),
                serde_json::to_string(&compiled.packet.spec).unwrap_or_default()
            ))),
            Vec::new(),
        );
    }

    // Build the word with a stratum boundary, and check the Successor
    // Predicate on the order the user actually wrote.
    let word = parser::word_for(&compiled, true);
    if let Some(d) = invariants::check_successor_predicate_with_ranks(&word, &compiled.ranks) {
        return stopped(Diagnostics::one(d), suggestions_for_ordered(&compiled, lexicon));
    }

    // The conservation identity, computed independently of the builder: the
    // word is a StratumBoundary over the surface-order composition, and M of it
    // must equal the product of the surface-order atoms.
    let expected = match compiled
        .atoms
        .iter()
        .try_fold(crate::rational::Rational64::ONE, |acc, p| {
            acc.checked_mul(crate::rational::Rational64::from_int(*p as i128))
        }) {
        Ok(v) => v,
        Err(e) => {
            return stopped(
                Diagnostics::one(Code::PM_11_ArithmeticOverflow.diagnostic(e.to_string())),
                Vec::new(),
            );
        }
    };

    let evaluation = invariants::enforce_all(&word, Some(expected));
    if !evaluation.diagnostics.is_empty() {
        return stopped(evaluation.diagnostics, suggestions_for_ordered(&compiled, lexicon));
    }

    let metrics = evaluation
        .metrics
        .expect("a non-diagnostic evaluation always carries metrics");
    let report = MetricReport::from_metrics(&metrics, &word);

    // Revocation algebra. `revoke` is Ap(19), a positive algebraic inverse, so
    // the line itself is a real MOC term and the gates above apply to it. Its
    // effect on conversational state is a separate concern and is applied here:
    // the named stratum and every stratum compiled above it are neutralised, and
    // the effective context depth returns to 0 without ever using Ap(1).
    //
    // A revocation is recorded as a tombstone rather than a live stratum. It
    // must not become the anaphor antecedent for the next turn, and pushing it
    // live would leave depth at 1 immediately after a reset to 0.
    if let Some(target) = &packet.spec.retracts {
        if let Err(d) = frame.retract(target) {
            return stopped(Diagnostics::one(d), Vec::new());
        }
        let stratum_id = frame.record_retraction(packet.clone());
        return Verdict::Named {
            name: assign_name(packet),
            metrics: report,
            stratum_id: Some(stratum_id),
            halt_silicon: false,
            is_receipt: false,
        };
    }

    let stratum_id = frame.push_stratum(packet.clone()).ok();

    Verdict::Named {
        name: assign_name(packet),
        metrics: report,
        stratum_id,
        halt_silicon: false,
        is_receipt: false,
    }
}

fn stopped(diagnostics: Diagnostics, suggestions: Vec<Suggestion>) -> Verdict {
    Verdict::Stopped {
        diagnostics: diagnostics.0,
        suggestions,
        halt_silicon: false,
        is_receipt: false,
    }
}

/// Suggestions for a refusal, where a usable alternative exists.
///
/// The arms are deliberate absences as much as they are presences. The engine
/// proposes *tokens*: the nearest indexed token to an unindexed one, or the
/// prime-index neighbours of an expansive atom. Both are questions about a
/// single token.
///
/// `L0_05_MaxDepthExceeded` is not that kind of refusal. The tokens are all
/// indexed and all correct; there are simply too many of them, and no token
/// substitutes for the absence of others. There is nothing to suggest that is
/// shorter without knowing which of the caller's anchors they meant to drop, so
/// the suggestion engine stays silent and the refusal carries the actionable
/// part instead: the word's own anchor count, the supported depth, and the
/// instruction to shorten it.
///
/// An API caller that wants a shorter word has to make that choice. That is a
/// civic decision, and it is not this layer's to make on their behalf.
fn suggestions_for(d: &Diagnostics, lexicon: &Lexicon) -> Vec<Suggestion> {
    let mut out = Vec::new();
    for diag in &d.0 {
        match diag.code.as_str() {
            "PM_1_UnindexedToken" => {
                if let Some(tok) = quoted(&diag.detail) {
                    out.extend(suggest::suggest(lexicon, &tok, None, None));
                }
            }
            "L0_08_PrimeOneForbidden" => {
                if let Some(tok) = quoted(&diag.detail) {
                    out.extend(suggest::suggest(lexicon, &tok, Some(1), None));
                }
            }
            "L0_11_SuccessorPredicate" => {}
            _ => {}
        }
    }
    dedup(out)
}

fn suggestions_for_ordered(c: &Compiled, lexicon: &Lexicon) -> Vec<Suggestion> {
    let _ = c;
    let _ = lexicon;
    Vec::new()
}

fn dedup(mut v: Vec<Suggestion>) -> Vec<Suggestion> {
    let mut seen = std::collections::BTreeSet::new();
    v.retain(|s| seen.insert(s.token.clone()));
    v
}

/// Extract the first single-quoted span from a diagnostic detail string.
fn quoted(detail: &str) -> Option<String> {
    let start = detail.find('\'')? + 1;
    let end = detail[start..].find('\'')? + start;
    Some(detail[start..end].to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::packet::{Operator, Params, Source, Spec, Target};

    fn frame() -> DialogueFrame {
        DialogueFrame::new()
    }

    fn deploy_packet(text: &str) -> ClaimPacket {
        let compiled = parser::compile(text, None, Lexicon::embedded()).unwrap_or_else(|d| panic!("{} : {}", text, d));
        compiled.packet
    }

    #[test]
    fn a_lawful_line_is_named() {
        let p = deploy_packet("deploy web-service \"api\"");
        let v = run(&p, &mut frame());
        assert!(v.is_named(), "{:?}", v);
        assert!(v.name().unwrap().starts_with("N-"));
    }

    #[test]
    fn halt_silicon_is_always_false() {
        for text in [
            "deploy web-service \"api\"",
            "deploy cluster \"api\" all replicas 3",
            "xyzzy",
            "",
        ] {
            let mut f = frame();
            let p = match parser::compile(text, None, Lexicon::embedded()) {
                Ok(c) => c.packet,
                Err(_) => {
                    // A line that does not compile never becomes a packet, so
                    // exercise the refusal path through a hand-built packet.
                    ClaimPacket {
                        spec: Spec {
                            operator: Operator::Deploy,
                            targets: vec![],
                            params: None,
                            anaphor: None,
                            retracts: None,
                        },
                        source: Source {
                            text: text.to_string(),
                            frame: None,
                        },
                    }
                }
            };
            let v = run(&p, &mut f);
            assert!(!v.halt_silicon(), "{} produced halt_silicon", text);
        }
    }

    // --- Revocation algebra -------------------------------------------------
    //
    // These exercise the frame effect of a `revoke`, which the prototype
    // computed metrics for and then ignored.

    /// Compile against a live frame, so anaphors and retraction targets resolve.
    fn compile_in(text: &str, f: &DialogueFrame) -> ClaimPacket {
        parser::compile(text, Some(f), Lexicon::embedded())
            .unwrap_or_else(|d| panic!("{} : {}", text, d))
            .packet
    }

    #[test]
    fn revoke_neutralises_its_target_and_everything_above_it() {
        let mut f = frame();
        run(&deploy_packet("deploy web-service \"api\""), &mut f);
        run(&compile_in("scale it replicas 3", &f), &mut f);
        assert_eq!(f.depth(), 2);

        let v = run(&compile_in("revoke it", &f), &mut f);
        assert!(v.is_named(), "{:?}", v);
        // `it` binds to S1, so S1 and everything compiled above it is dead. S0
        // was not compiled against S1 and is independently valid, so it stays.
        assert!(!f.stratum("S1").unwrap().live, "S1 must be dead");
        // S2 is the tombstone recording the revocation itself: present, not live.
        assert!(!f.stratum("S2").unwrap().live, "S2 is the tombstone");
        assert_eq!(f.depth(), 1);
        assert_eq!(f.most_recent_live_stratum(), Some("S0"));
        // The roadmap says a revocation "reset[s] the effective context depth
        // to 0". That sentence and the tail-pop rule below agree only when the
        // target is the root. See ADR-PM-0021: the tail-pop reading is the one
        // implemented, because it destroys the least and keeps `retracts`
        // meaningful. The single-stratum case, which is the roadmap's own
        // example, satisfies both readings.
        assert_eq!(f.resolve_anaphor().map(|(_, id)| id), Some("S0".to_string()));
    }

    #[test]
    fn a_revocation_is_recorded_but_never_live() {
        let mut f = frame();
        run(&deploy_packet("deploy web-service \"api\""), &mut f);
        let v = run(&compile_in("revoke it", &f), &mut f);
        let Verdict::Named { stratum_id, .. } = &v else {
            panic!("expected named, got {:?}", v)
        };
        let id: &str = stratum_id.as_deref().unwrap();
        let s = f.stratum(id).expect("the revocation is recorded");
        assert!(!s.live, "a tombstone must not be live");
        assert_eq!(s.packet.spec.operator, Operator::Revoke);
        // It is excluded from the live view, so it cannot be an antecedent.
        assert_eq!(f.most_recent_live_stratum(), None);
        assert_eq!(f.resolve_anaphor(), None);
    }

    #[test]
    fn a_second_revocation_has_nothing_live_to_retract() {
        let mut f = frame();
        run(&deploy_packet("deploy web-service \"api\""), &mut f);
        run(&compile_in("revoke it", &f), &mut f);
        let d = parser::compile("revoke it", Some(&f), Lexicon::embedded()).unwrap_err();
        assert!(
            d.0.iter().any(|x| x.code == Code::PM_8_UnresolvableAnaphor.as_str()),
            "{:?}",
            d
        );
    }

    #[test]
    fn a_revocation_against_a_dead_stratum_is_refused() {
        let mut f = frame();
        run(&deploy_packet("deploy web-service \"api\""), &mut f);
        run(&compile_in("revoke it", &f), &mut f);
        // Compile against the pre-revocation state so the target is known, then
        // run it against the post-revocation frame. The name no longer resolves.
        let mut g = frame();
        run(&deploy_packet("deploy web-service \"api\""), &mut g);
        let stale = compile_in("scale it replicas 3", &g);
        let mut h = frame();
        run(&deploy_packet("deploy web-service \"api\""), &mut h);
        run(&compile_in("revoke it", &h), &mut h);
        let v = run(&stale, &mut h);
        assert!(!v.is_named(), "{:?}", v);
    }

    #[test]
    fn is_receipt_is_always_false() {
        let p = deploy_packet("deploy web-service \"api\"");
        let v = run(&p, &mut frame());
        assert!(!v.is_receipt());
        assert!(!v.is_receipt());
    }

    #[test]
    fn run_is_deterministic() {
        let p = deploy_packet("deploy web-service \"api\" replicas 3");
        let a = run(&p, &mut frame());
        let b = run(&p, &mut frame());
        assert_eq!(a, b);
    }

    #[test]
    fn names_are_stable_across_processes() {
        let p = deploy_packet("deploy web-service \"api\"");
        let n1 = assign_name(&p);
        let n2 = assign_name(&p);
        assert_eq!(n1, n2);
        assert_eq!(n1.len(), 2 + 16);
    }

    #[test]
    fn a_refused_line_is_stopped_with_diagnostics() {
        let p = ClaimPacket {
            spec: Spec {
                operator: Operator::Deploy,
                targets: vec![],
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "deploy frobnicated gizmo".into(),
                frame: None,
            },
        };
        let v = run(&p, &mut frame());
        assert!(v.is_stopped());
        assert_eq!(v.diagnostics()[0].code, "PM_1_UnindexedToken");
    }

    #[test]
    fn an_unindexed_token_produces_distance_suggestions() {
        let p = ClaimPacket {
            spec: Spec {
                operator: Operator::Deploy,
                targets: vec![],
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "deploy databse \"api\"".into(),
                frame: None,
            },
        };
        let v = run(&p, &mut frame());
        assert!(v.is_stopped());
        let Verdict::Stopped { suggestions, .. } = &v else {
            panic!()
        };
        assert!(suggestions.iter().any(|s| s.token == "database"), "{:?}", suggestions);
    }

    #[test]
    fn an_expansive_token_gets_the_retraction_substitute() {
        let p = ClaimPacket {
            spec: Spec {
                operator: Operator::Deploy,
                targets: vec![],
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "deploy cluster \"api\" all replicas 3".into(),
                frame: None,
            },
        };
        let v = run(&p, &mut frame());
        let Verdict::Stopped { suggestions, .. } = &v else {
            panic!()
        };
        assert!(suggestions.iter().any(|s| s.token == "revoke"), "{:?}", suggestions);
    }

    #[test]
    fn a_packet_whose_text_disagrees_with_its_spec_is_refused() {
        let mut p = deploy_packet("deploy web-service \"api\"");
        p.spec.params = Some(Params { replicas: Some(7) });
        let v = run(&p, &mut frame());
        assert!(v.is_stopped());
        assert_eq!(v.diagnostics()[0].code, "PM_9_SchemaViolation");
        assert!(v.diagnostics()[0].detail.contains("does not match"));
    }

    #[test]
    fn an_unaddressed_claim_is_refused_by_the_grammar_before_any_verdict() {
        // `PM_17_UnaddressedClaim` is the gate ADR-PM-AGENT-020 names for this,
        // and `packet::unaddressed_claim` implements it. It is deliberately NOT
        // wired into this transducer, because the CNL grammar already refuses
        // every unaddressed claim first, as `PM_3_MissingArgument`.
        //
        // Recorded here because "the named gate does not fire" reads like a
        // defect and is not one. Wiring it in anyway would make it dead code
        // behind a more specific refusal — a gate that can never be reached,
        // which is a check that has never failed and therefore does not
        // constrain anything.
        //
        // If the grammar ever gains an operator that legitimately takes no
        // target, this changes: the gate becomes reachable and must be wired
        // into `run_with_lexicon` after the spec-match check.
        let d = parser::compile("deploy", Some(&frame()), Lexicon::embedded()).unwrap_err();
        assert_eq!(d.codes(), vec!["PM_3_MissingArgument"]);
    }

    #[test]
    fn a_refused_packet_leaves_the_frame_untouched() {
        let mut f = frame();
        let bad = ClaimPacket {
            spec: Spec {
                operator: Operator::Deploy,
                targets: vec![],
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "deploy frobnicated gizmo".into(),
                frame: None,
            },
        };
        run(&bad, &mut f);
        assert!(f.is_empty());
    }

    #[test]
    fn a_named_packet_pushes_a_stratum() {
        let mut f = frame();
        let p = deploy_packet("deploy web-service \"api\"");
        let v = run(&p, &mut f);
        let Verdict::Named { stratum_id, .. } = &v else {
            panic!()
        };
        assert_eq!(stratum_id.as_deref(), Some("S0"));
        assert_eq!(f.depth(), 1);
    }

    #[test]
    fn out_of_order_arguments_are_refused() {
        let p = ClaimPacket {
            spec: Spec {
                operator: Operator::Deploy,
                targets: vec![Target {
                    sector: "web-service".into(),
                    name: "api".into(),
                }],
                params: Some(Params { replicas: Some(3) }),
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "replicas 3 web-service api deploy".into(),
                frame: None,
            },
        };
        let v = run(&p, &mut frame());
        // The line does not compile at all, so the refusal comes from the parse.
        assert!(v.is_stopped());
    }

    #[test]
    fn exact_metrics_are_carried_on_the_named_path() {
        let p = deploy_packet("deploy web-service \"api\" replicas 3");
        let v = run(&p, &mut frame());
        let Verdict::Named { metrics, .. } = &v else { panic!() };
        assert_eq!(metrics.gate2_threshold, "999999/1000000");
        assert_eq!(metrics.epsilon_ag, "1/1000000");
        assert!(!metrics.c.is_empty());
        assert!(metrics.atoms.contains(&2));
    }

    #[test]
    fn metric_rendering_is_byte_identical_across_runs() {
        let p = deploy_packet("deploy web-service \"api\" replicas 3");
        let a = run(&p, &mut frame());
        let b = run(&p, &mut frame());
        let (Verdict::Named { metrics: ma, .. }, Verdict::Named { metrics: mb, .. }) = (a, b) else {
            panic!()
        };
        assert_eq!(ma.c_decimal, mb.c_decimal);
        assert_eq!(ma.rsc_decimal, mb.rsc_decimal);
    }

    #[test]
    fn exit_codes_distinguish_refusal_classes() {
        let named = run(&deploy_packet("deploy web-service \"api\""), &mut frame());
        assert_eq!(named.exit_code(), 0);

        let lexical = ClaimPacket {
            spec: Spec {
                operator: Operator::Deploy,
                targets: vec![],
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "deploy frobnicated gizmo".into(),
                frame: None,
            },
        };
        assert_eq!(run(&lexical, &mut frame()).exit_code(), 2);

        let expansive = ClaimPacket {
            spec: Spec {
                operator: Operator::Deploy,
                targets: vec![],
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "deploy cluster \"api\" all replicas 3".into(),
                frame: None,
            },
        };
        assert_eq!(run(&expansive, &mut frame()).exit_code(), 3);
    }

    #[test]
    fn verdict_serialises_with_explicit_negative_constants() {
        let v = run(&deploy_packet("deploy web-service \"api\""), &mut frame());
        let j = serde_json::to_string(&v).unwrap();
        assert!(j.contains("\"halt_silicon\":false"), "{}", j);
        assert!(j.contains("\"is_receipt\":false"), "{}", j);
    }

    #[test]
    fn quoted_extraction_is_exact() {
        assert_eq!(quoted("token 'foo' at position 2").as_deref(), Some("foo"));
        assert_eq!(quoted("no quotes here"), None);
    }
}
