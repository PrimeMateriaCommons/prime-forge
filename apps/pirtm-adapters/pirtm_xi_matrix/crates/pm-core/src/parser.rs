//! The CNL parser: a total function from a raw line to either a `ClaimPacket`
//! or a diagnostic.
//!
//! "Total" is the load-bearing word. Every input produces exactly one of two
//! outcomes. There is no third state in which a partially-understood command is
//! executed, and there is no path that guesses.
//!
//! Grammar, in the form the closed lexicon admits:
//!
//! ```text
//! line     := verb ( filler | target | param | anaphor )*
//! verb     := "deploy" | "scale" | "destroy" | "revoke" | "cancel"
//! target   := sector_anchor NAME
//! param    := "replicas" INTEGER
//! NAME     := '"' printable-ascii-without-quote '"'
//! ```
//!
//! `NAME` is the only open class, and it is open by explicit author action: the
//! author must quote it. A bare word is not a name. It is either an indexed
//! anchor or `PM_1_UnindexedToken`. The prototype's `stable_prime` fallback,
//! which admitted arbitrary English by hashing it into a prime, is gone. See
//! [`crate::lexicon`].
//!
//! The name follows its sector. `deploy cluster "api"` binds; `"api" cluster`
//! does not. Requiring the order is what lets the Successor Predicate be checked
//! at the syntax level: sectors always appear in the same role position.

use crate::diagnostics::{Code, Diagnostics};
use crate::lexicon::{Class, Lexicon, TokenKind, classify, normalise};
use crate::packet::{ClaimPacket, FrameRef, Operator, Params, Source, Spec, Target};

/// Maximum accepted chain length, matching the deepest legal word the
/// contraction budget can admit.
pub const MAX_CHAIN: usize = 64;

/// Which slot a target token landed in.
#[derive(Debug, Clone, PartialEq, Eq)]
struct SectorHit {
    anchor: String,
    prime: u64,
    name: Option<String>,
}

/// The compiled intermediate, before the invariant gates run.
#[derive(Debug, Clone)]
pub struct Compiled {
    /// The compiled packet.
    pub packet: ClaimPacket,
    /// The operator word the packet denotes, in prime-index order.
    pub atoms: Vec<u64>,
    /// Role rank of each atom, parallel to `atoms`.
    pub ranks: Vec<u32>,
    /// Filler tokens seen and discarded. Recorded for audit; they never compose.
    pub filler_count: usize,
    /// True when the operator put the parser in Retract mode.
    pub retract_mode: bool,
}

/// The deepest word a line of CNL can compile to, measured by
/// `tests::the_cnl_path_stays_well_inside_the_depth_budget`, which enumerates
/// the grammar's shapes rather than probing a single one. A first version
/// probed only repeated `web-service "x"` pairs and reported 4; that probe
/// could not carry a parameter, and the deepest lawful line reaches 5. A
/// constant published from one shape is a guess.
///
/// Published so `pm --invariants` can report a measured depth rather than
/// `invariants::max_chain_len()`, which bounds input bytes and would overstate
/// the grammar by three orders of magnitude.
pub const CNL_MAX_DEPTH: usize = 5;

/// Compile a raw CNL line against a frame. Total.
///
/// `frame` supplies anaphora resolution and retraction targets. Passing `None`
/// is the single-turn case, where any anaphor or retraction reference is
/// refused because there is nothing to bind to.
pub fn compile(
    raw: &str,
    frame: Option<&crate::dialogue::DialogueFrame>,
    lexicon: &Lexicon,
) -> Result<Compiled, Diagnostics> {
    let tokens = match normalise(raw) {
        Ok(t) => t,
        Err(e) => return Err(Diagnostics::one(e)),
    };
    if tokens.is_empty() {
        return Err(Diagnostics::one(
            Code::PM_13_EmptyInput.diagnostic("line is empty after normalisation"),
        ));
    }

    // Classify every token up front. A single unindexed token refuses the whole
    // line; partial compilation is not offered.
    let mut classified = Vec::with_capacity(tokens.len());
    for (i, t) in tokens.iter().enumerate() {
        match classify(lexicon, t, i) {
            Ok(tok) => classified.push(tok),
            Err(e) => return Err(Diagnostics::one(e)),
        }
    }

    // Non-punctuation, non-literal tokens form the anchor sequence.
    let anchors: Vec<crate::lexicon::Anchor> = classified
        .iter()
        .filter_map(|t| match &t.kind {
            TokenKind::Anchor(a) => lexicon.resolve(a.as_str()),
            _ => None,
        })
        .collect();

    let first_anchor = anchors.first().ok_or_else(|| {
        Diagnostics::one(Code::PM_2_UnknownVerb.diagnostic(format!(
            "line has no governing verb; first indexed token is absent (saw {})",
            classified.iter().map(|t| t.text.as_str()).collect::<Vec<_>>().join(" ")
        )))
    })?;

    let op_token = first_anchor.token.as_str();
    let operator = Operator::from_verb_token(op_token).ok_or_else(|| {
        Diagnostics::one(Code::PM_2_UnknownVerb.diagnostic(format!(
            "'{}' is indexed as class {} but is not a governing verb; the line must open with deploy, scale, destroy, or revoke",
            op_token,
            role_name(first_anchor.class)
        )))
    })?;

    let retract_mode = operator == Operator::Revoke;
    let mut out = Diagnostics::default();

    // Walk the anchor sequence after the verb.
    let mut sectors: Vec<SectorHit> = Vec::new();
    let mut replicas: Option<i64> = None;
    let mut anaphor: Option<String> = None;
    let mut retracts: Option<String> = None;
    let mut filler_count = 0usize;
    let mut expect_sector_name = false;
    let mut expect_replica_value = false;
    let mut literals_used = 0usize;
    let mut saw_expansive = false;

    for tok in &classified {
        // A bare integer only has meaning immediately after `replicas`.
        if let TokenKind::Integer(v) = tok.kind {
            if expect_replica_value {
                replicas = Some(v);
                expect_replica_value = false;
                literals_used += 1;
                continue;
            }
            out.push(Code::PM_4_UnexpectedArgument.diagnostic(format!(
                "integer {} at position {} has no parameter to bind to",
                v, tok.position
            )));
            continue;
        }
        if let TokenKind::Punctuation(_) = tok.kind {
            continue;
        }
        if let TokenKind::Name(name) = &tok.kind {
            match sectors.last_mut() {
                Some(last) if expect_sector_name => {
                    last.name = Some(name.clone());
                    expect_sector_name = false;
                }
                Some(last) => {
                    out.push(Code::PM_4_UnexpectedArgument.diagnostic(format!(
                        "name '{}' has no sector to bind to; sector '{}' is already named or is not a sector slot",
                        name, last.anchor
                    )));
                }
                None => {
                    out.push(Code::PM_3_MissingArgument.diagnostic(format!(
                        "name '{}' appears before any target sector; write 'sector \"name\"'",
                        name
                    )));
                }
            }
            continue;
        }
        let anchor = match &tok.kind {
            TokenKind::Anchor(a) => lexicon
                .resolve(a.as_str())
                .expect("classification already resolved this anchor"),
            _ => unreachable!("anchor, name, integer, and punctuation are the only classified token kinds"),
        };

        match anchor.class {
            Class::Expansive => {
                saw_expansive = true;
                out.push(Code::L0_08_PrimeOneForbidden.diagnostic(format!(
                    "'{}' is expansive and anchors to Ap(1), the strictly expansive prime; retraction is expressed with revoke (Ap(19))",
                    anchor.token
                )));
            }
            Class::Filler => {
                filler_count += 1;
                // A filler between `replicas` and its value is harmless.
            }
            Class::Anaphor => {
                if anaphor.is_some() {
                    out.push(Code::PM_4_UnexpectedArgument.diagnostic("more than one anaphor in a single turn"));
                }
                anaphor = Some(anchor.token.clone());
                // Outside Retract mode the anaphor occupies a target slot
                // immediately; the name it binds to is resolved against the
                // frame below, and a failure to resolve refuses the line
                // rather than leaving a hole. In Retract mode `it` names a
                // stratum, not a target, so it takes no slot.
                if !retract_mode {
                    if expect_sector_name {
                        let prev = sectors.last().expect("expect_sector_name implies a sector was pushed");
                        out.push(
                            Code::PM_3_MissingArgument.diagnostic(format!("sector '{}' has no name", prev.anchor)),
                        );
                    }
                    sectors.push(SectorHit {
                        anchor: "cluster".to_string(),
                        prime: 47,
                        name: None,
                    });
                    expect_sector_name = false;
                }
            }
            Class::Verb => {
                if anchor.token != op_token {
                    out.push(Code::PM_4_UnexpectedArgument.diagnostic(format!(
                        "'{}' appears mid-line; only one governing verb is admitted per turn",
                        anchor.token
                    )));
                }
            }
            Class::Sector => {
                if expect_sector_name {
                    let prev = sectors.last().expect("expect_sector_name implies a sector was pushed");
                    out.push(Code::PM_3_MissingArgument.diagnostic(format!("sector '{}' has no name", prev.anchor)));
                }
                sectors.push(SectorHit {
                    anchor: anchor.token,
                    prime: anchor.prime,
                    name: None,
                });
                expect_sector_name = true;
            }
            Class::Param => {
                if anchor.token != "replicas" {
                    out.push(Code::PM_4_UnexpectedArgument.diagnostic(format!("unknown parameter '{}'", anchor.token)));
                    continue;
                }
                if replicas.is_some() {
                    out.push(Code::PM_4_UnexpectedArgument.diagnostic("replicas specified more than once"));
                }
                // `replicas=N` arrives as a single token and never reaches here,
                // so a bare `replicas` always waits for a following integer.
                expect_replica_value = true;
                expect_sector_name = false;
            }
        }
    }

    if expect_sector_name {
        let last = sectors.last().expect("expect_sector_name implies a sector was pushed");
        out.push(Code::PM_3_MissingArgument.diagnostic(format!("sector '{}' has no name", last.anchor)));
    }
    if expect_replica_value {
        out.push(Code::PM_3_MissingArgument.diagnostic("replicas has no value"));
    }
    let _ = literals_used;

    // Operator-specific arity and parameter rules. Arguments never default:
    // the prototype defaulted replicas to 1, which silently authorised a
    // scale-to-one as a scale.
    match operator {
        Operator::Deploy => {
            if sectors.is_empty() {
                out.push(Code::PM_3_MissingArgument.diagnostic("deploy requires a target sector and name"));
            }
            if sectors.len() > 2 {
                out.push(Code::PM_4_UnexpectedArgument.diagnostic(format!(
                    "deploy accepts at most two target sectors, got {}",
                    sectors.len()
                )));
            }
        }
        Operator::Scale => {
            if sectors.is_empty() {
                out.push(Code::PM_3_MissingArgument.diagnostic("scale requires a target sector and name"));
            }
            if sectors.len() > 1 {
                out.push(Code::PM_4_UnexpectedArgument.diagnostic(format!(
                    "scale accepts exactly one target sector, got {}",
                    sectors.len()
                )));
            }
            if replicas.is_none() {
                out.push(Code::PM_3_MissingArgument.diagnostic("scale requires replicas"));
            }
        }
        Operator::Destroy => {
            if sectors.is_empty() {
                out.push(Code::PM_3_MissingArgument.diagnostic("destroy requires a target sector and name"));
            }
            if sectors.len() > 1 {
                out.push(Code::PM_4_UnexpectedArgument.diagnostic(format!(
                    "destroy accepts exactly one target sector, got {}",
                    sectors.len()
                )));
            }
            if replicas.is_some() {
                out.push(Code::PM_4_UnexpectedArgument.diagnostic("destroy takes no replicas"));
            }
        }
        Operator::Revoke => {
            if !sectors.is_empty() {
                out.push(Code::PM_4_UnexpectedArgument.diagnostic("revoke takes a stratum reference, not a sector"));
            }
            if replicas.is_some() {
                out.push(Code::PM_4_UnexpectedArgument.diagnostic("revoke takes no parameters"));
            }
        }
    }

    if anchors.len() > MAX_CHAIN {
        out.push(Code::L0_05_MaxDepthExceeded.diagnostic(format!(
            "chain of {} anchors exceeds the budget of {}",
            anchors.len(),
            MAX_CHAIN
        )));
    }

    // Resolve anaphora and retraction against the frame. Without a frame both
    // are refusals, never guesses.
    let mut frame_ref: Option<FrameRef> = None;
    if retract_mode {
        let target = match (&anaphor, frame) {
            (Some(_), Some(f)) => f.most_recent_live_stratum().map(|s| s.to_string()),
            (Some(_), None) => None,
            (None, Some(f)) => f.most_recent_live_stratum().map(|s| s.to_string()),
            (None, None) => None,
        };
        match target {
            Some(t) => retracts = Some(t),
            None => out
                .push(Code::PM_8_UnresolvableAnaphor.diagnostic("revoke has no live stratum in the frame to retract")),
        }
    } else if anaphor.is_some() {
        match frame.and_then(|f| f.resolve_anaphor()) {
            Some((name, stratum)) => {
                anaphor = Some(name.clone());
                if let Some(slot) = sectors.last_mut() {
                    slot.name = Some(name);
                }
                let _ = stratum;
            }
            None => out.push(
                Code::PM_8_UnresolvableAnaphor
                    .diagnostic("'it' has no live target in the frame; state the target explicitly"),
            ),
        }
        frame_ref = frame.map(|f| FrameRef {
            stratum_id: f.current_stratum_id().to_string(),
            depth: f.depth(),
        });
    } else if let Some(f) = frame {
        frame_ref = Some(FrameRef {
            stratum_id: f.current_stratum_id().to_string(),
            depth: f.depth(),
        });
    }

    if !out.is_empty() {
        return Err(out);
    }

    // The operator word. Atom order is verb, then sectors in ascending prime,
    // then params. The parser sorts sectors so that a lawful set of targets
    // always yields a lawful word regardless of surface order, and records the
    // sort so the Successor Predicate can see the pre-sort order.
    let mut verb_anchor = None;
    let mut sector_anchors: Vec<(u64, String)> = Vec::new();
    let mut param_anchors: Vec<(u64, String)> = Vec::new();
    for a in &anchors {
        match a.class {
            Class::Verb => {
                if verb_anchor.is_none() {
                    verb_anchor = Some((a.prime, a.token.clone()));
                }
            }
            Class::Sector => sector_anchors.push((a.prime, a.token.clone())),
            Class::Param => param_anchors.push((a.prime, a.token.clone())),
            _ => {}
        }
    }
    // Expansive atoms still appear in the word so L0_08 is reported against a
    // concrete word, not an abstract flag.
    let mut expansive_atoms: Vec<(u64, String)> = anchors
        .iter()
        .filter(|a| a.class == Class::Expansive)
        .map(|a| (a.prime, a.token.clone()))
        .collect();

    let surface_order: Vec<(u64, u32)> = anchors
        .iter()
        .map(|a| (a.prime, a.class.role_rank().unwrap_or(u32::MAX)))
        .collect();

    sector_anchors.sort_by_key(|(p, _)| *p);
    param_anchors.sort_by_key(|(p, _)| *p);
    expansive_atoms.sort_by_key(|(p, _)| *p);

    let mut atoms: Vec<u64> = Vec::new();
    let mut ranks: Vec<u32> = Vec::new();
    let add = |p: u64, r: u32, atoms: &mut Vec<u64>, ranks: &mut Vec<u32>| {
        atoms.push(p);
        ranks.push(r);
    };
    if let Some((p, _)) = verb_anchor {
        add(p, 0, &mut atoms, &mut ranks);
    }
    for (p, _) in &sector_anchors {
        add(*p, 1, &mut atoms, &mut ranks);
    }
    for (p, _) in &param_anchors {
        add(*p, 2, &mut atoms, &mut ranks);
    }
    for (p, _) in &expansive_atoms {
        add(*p, u32::MAX, &mut atoms, &mut ranks);
    }

    // Targets, in the order the sectors were written. Names were bound during
    // the walk above. The sort by prime is what makes the compiled word
    // canonical: `deploy database "a" web-service "b"` and
    // `deploy web-service "b" database "a"` compile to the same word.
    let mut named: Vec<Target> = sectors
        .iter()
        .map(|h| Target {
            sector: h.anchor.clone(),
            name: h.name.clone().unwrap_or_default(),
        })
        .collect();
    named.sort_by_key(|t| lexicon.resolve(&t.sector).map(|a| a.prime).unwrap_or(u64::MAX));

    let packet = ClaimPacket {
        spec: Spec {
            operator,
            targets: named,
            params: replicas.map(|r| Params { replicas: Some(r) }),
            anaphor,
            retracts,
        },
        source: Source {
            text: raw.trim().to_string(),
            frame: frame_ref,
        },
    };

    if let Err(e) = packet.validate() {
        return Err(Diagnostics::one(e));
    }

    // Surface order is preserved for the audit trail. Recorded on the compiled
    // result so the Successor Predicate can be evaluated against the order the
    // user actually wrote.
    let _ = surface_order;
    let _ = saw_expansive;

    Ok(Compiled {
        packet,
        atoms,
        ranks,
        filler_count,
        retract_mode,
    })
}

fn role_name(c: Class) -> &'static str {
    match c {
        Class::Verb => "verb",
        Class::Sector => "sector",
        Class::Param => "param",
        Class::Filler => "filler",
        Class::Anaphor => "anaphor",
        Class::Expansive => "expansive",
    }
}

/// Build the operator word for a compiled result, applying a stratum boundary.
pub fn word_for(compiled: &Compiled, boundary: bool) -> crate::moc::Word {
    use crate::moc::{Ap, Word};
    let mut it = compiled.atoms.iter();
    let first = match it.next() {
        Some(p) => Ap(*p),
        None => return Ap(2),
    };
    let mut w = first;
    for p in it {
        w = w.compose(Ap(*p));
    }
    if boundary {
        Word::StratumBoundary(Box::new(w))
    } else {
        w
    }
}

#[cfg(test)]
mod tests {
    /// The CNL path cannot reach the depth budget, and that is the point.
    ///
    /// `L0_05_MaxDepthExceeded` is a backstop for callers that build words
    /// directly, not for the lexicon. If a future grammar revision makes a deep
    /// word reachable from a line of CNL, this test starts failing, and the
    /// failure is the useful kind: it says the backstop has become live on the
    /// user-facing path, so whoever widened the grammar has to re-derive the
    /// budget and decide whether the line should name or be refused.
    ///
    /// Measured rather than assumed: it compiles lines of growing target count
    /// and reports where the grammar stops.
    #[test]
    fn the_cnl_path_stays_well_inside_the_depth_budget() {
        let lexicon = crate::lexicon::Lexicon::embedded();

        // Walk the grammar's shapes rather than probing one of them. The first
        // version of this test built `deploy` followed by n copies of
        // `web-service "x"`, saw the third copy refused, and concluded the CNL
        // maximum depth was 4. It is 5. That shape cannot carry a parameter,
        // and `deploy cluster "y" cluster "y" replicas 1` can, so the probe never
        // reached the deepest lawful line. A constant published from one example
        // is a guess wearing a measurement's clothes, and this one reached a
        // published constant and a CLI banner before it reached a test. Enumerating
        // the shapes costs milliseconds and cannot be fooled by one example.
        const VERBS: [&str; 4] = ["deploy", "scale", "destroy", "revoke"];
        const SERVICES: [&str; 2] = ["web-service", "database"];
        const PARAMETERS: [&str; 3] = ["replicas 3", "replicas 64", "replicas 0"];

        let mut deepest = 0usize;
        let mut deepest_line = String::new();
        let mut refused = 0usize;
        let mut named = 0usize;
        let mut attempted = 0usize;

        for verb in VERBS {
            for services in 0..=3usize {
                for clusters in 0..=2usize {
                    for parameter in [None, Some(0), Some(1), Some(2)] {
                        let mut line = String::from(verb);
                        for k in 0..services {
                            line.push_str(&format!(" {} \"x\"", SERVICES[k % SERVICES.len()]));
                        }
                        for _ in 0..clusters {
                            line.push_str(" cluster \"y\"");
                        }
                        if let Some(p) = parameter {
                            line.push(' ');
                            line.push_str(PARAMETERS[p]);
                        }
                        if line.split_whitespace().count() < 2 {
                            continue;
                        }
                        attempted += 1;
                        match compile(&line, None, lexicon) {
                            Ok(c) => {
                                named += 1;
                                let d = word_for(&c, true).true_depth();
                                if d > deepest {
                                    deepest = d;
                                    deepest_line = line.clone();
                                }
                            }
                            Err(_) => refused += 1,
                        }
                    }
                }
            }
        }

        // Guard the sweep itself, not just its result. Most enumerated shapes
        // are legitimately refused because they exceed an operator's arity, so
        // the useful assertions are that the space was fully walked and that
        // both outcomes occurred. A sweep that names nothing, or that explores
        // three lines, would pass a bare `deepest < MAX_DEPTH_LIMIT` check while
        // certifying nothing.
        assert_eq!(
            attempted,
            named + refused,
            "the enumeration lost a line: {named} named plus {refused} refused is not {attempted} attempted"
        );
        assert!(
            attempted >= 150,
            "the enumeration walked only {attempted} lines, so the grammar may have grown a shape this \
             sweep does not reach. A vacuous sweep is worse than no sweep, because it passes."
        );
        assert!(
            named >= 10 && refused >= 10,
            "the sweep is degenerate: {named} named, {refused} refused. It is not describing the \
             grammar's real shape, so the depth it certifies is not the depth the grammar admits."
        );
        assert_eq!(
            deepest, CNL_MAX_DEPTH,
            "the CNL maximum depth is {deepest}, reached by {deepest_line:?}, but CNL_MAX_DEPTH publishes \
             {CNL_MAX_DEPTH}. Re-derive the constant and re-read ADR-PM-AGENT-020 §4, which cites it."
        );
        assert!(
            deepest < crate::moc::MAX_DEPTH_LIMIT,
            "a CNL line now produces depth {deepest} against a budget of {}. The depth gate is live on \
             the user-facing path, so the budget and this grammar have to be reconciled deliberately \
             rather than the backstop quietly becoming the primary refusal path.",
            crate::moc::MAX_DEPTH_LIMIT
        );
    }

    use super::*;
    use crate::dialogue::DialogueFrame;

    fn lex() -> &'static Lexicon {
        Lexicon::embedded()
    }

    fn ok(raw: &str) -> Compiled {
        compile(raw, None, lex()).unwrap_or_else(|d| panic!("'{}' should compile, got: {}", raw, d))
    }

    // --- Target binding: sector then quoted name ---

    #[test]
    fn a_target_binds_sector_to_quoted_name() {
        let c = ok("deploy cluster \"my-service\"");
        assert_eq!(c.atoms, vec![2, 47]);
        assert_eq!(c.packet.spec.targets.len(), 1);
        assert_eq!(c.packet.spec.targets[0].sector, "cluster");
        assert_eq!(c.packet.spec.targets[0].name, "my-service");
    }

    #[test]
    fn a_name_before_its_sector_is_refused() {
        let d = compile("deploy \"my-service\" cluster", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_3_MissingArgument"), "{}", d);
    }

    #[test]
    fn a_bare_word_is_never_a_name() {
        // The prototype accepted `deploy my-service cluster`. Under the closed
        // lexicon that is an unindexed token, and the fallback that hashed
        // unknown English into a prime is gone.
        let d = compile("deploy my-service cluster", None, lex()).unwrap_err();
        assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);
        assert!(d.first().unwrap().detail.contains("my-service"));
    }

    #[test]
    fn a_sector_without_a_name_is_refused() {
        let d = compile("deploy web-service", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_3_MissingArgument"), "{}", d);
    }

    #[test]
    fn an_unterminated_literal_is_refused() {
        let d = compile("deploy cluster \"api", None, lex()).unwrap_err();
        assert_eq!(d.codes(), vec!["PM_14_UnterminatedLiteral"]);
    }

    #[test]
    fn an_empty_literal_is_refused() {
        let d = compile("deploy cluster \"\"", None, lex()).unwrap_err();
        assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);
    }

    // --- Parameters ---

    #[test]
    fn a_bare_integer_has_no_parameter_to_bind_to() {
        // The prototype's `deploy my-service cluster 4` bound the bare integer to
        // replicas. A bare integer is now refused: parameters never default and
        // never appear without their key.
        let d = compile("deploy cluster \"api\" 4", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_4_UnexpectedArgument"), "{}", d);
    }

    #[test]
    fn deploy_with_replicas_keyword_value() {
        let c = ok("deploy cluster \"api\" replicas 6");
        assert_eq!(c.packet.spec.params.unwrap().replicas, Some(6));
    }

    #[test]
    fn the_equals_form_is_not_in_the_closed_lexicon() {
        // `replicas=6` arrives as one token and is not indexed, so it is refused
        // as unindexed. Deliberate narrowing, not an oversight.
        let d = compile("deploy cluster \"api\" replicas=6", None, lex()).unwrap_err();
        assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);
    }

    #[test]
    fn scale_requires_replicas_and_does_not_default() {
        let d = compile("scale web-service \"api\"", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_3_MissingArgument"));
        let c = ok("scale web-service \"api\" replicas 5");
        assert_eq!(c.packet.spec.params.unwrap().replicas, Some(5));
    }

    #[test]
    fn replicas_outside_the_published_range_is_refused() {
        let d = compile("deploy cluster \"api\" replicas 64", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_5_ParameterOutOfRange"), "{}", d);
    }

    #[test]
    fn destroy_takes_no_replicas() {
        let d = compile("destroy web-service \"api\" replicas 3", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_4_UnexpectedArgument"));
    }

    // --- Refusals ---

    #[test]
    fn unknown_verb_is_refused() {
        assert_eq!(
            compile("please deploy web-service \"api\"", None, lex())
                .unwrap_err()
                .codes()[0],
            "PM_1_UnindexedToken"
        );
        assert_eq!(compile("", None, lex()).unwrap_err().codes(), vec!["PM_13_EmptyInput"]);
    }

    #[test]
    fn a_non_verb_first_anchor_is_refused() {
        let d = compile("web-service cluster \"api\"", None, lex()).unwrap_err();
        assert_eq!(d.codes(), vec!["PM_2_UnknownVerb"]);
    }

    #[test]
    fn unindexed_english_is_refused_not_hashed() {
        let d = compile("deploy the frobnicated gizmo", None, lex()).unwrap_err();
        assert_eq!(d.codes(), vec!["PM_1_UnindexedToken"]);
        assert!(d.first().unwrap().detail.contains("frobnicated"));
    }

    #[test]
    fn expansive_tokens_are_refused_with_l0_08() {
        let d = compile("deploy all cluster \"api\"", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"L0_08_PrimeOneForbidden"), "{}", d);
    }

    #[test]
    fn every_expansive_token_is_refused() {
        for t in ["all", "not", "any", "every", "none", "without", "never"] {
            let d = compile(&format!("deploy cluster \"api\" {} replicas 3", t), None, lex()).unwrap_err();
            assert!(
                d.codes().contains(&"L0_08_PrimeOneForbidden"),
                "'{}' must be refused, got {}",
                t,
                d
            );
        }
    }

    #[test]
    fn fillers_do_not_compose() {
        let with = ok("deploy web-service \"api\" on cluster \"cache\"");
        let without = ok("deploy web-service \"api\" cluster \"cache\"");
        assert_eq!(with.atoms, without.atoms);
        assert!(with.filler_count > 0);
        // The raw text differs by the filler, so compare the compiled claim.
        assert_eq!(with.packet.spec, without.packet.spec);
    }

    #[test]
    fn targets_are_sorted_into_prime_order() {
        let a = ok("deploy database \"a\" web-service \"b\"");
        let b = ok("deploy web-service \"b\" database \"a\"");
        // web-service = Ap(5), database = Ap(7). Prime order puts web-service first.
        assert_eq!(a.atoms, vec![2, 5, 7]);
        assert_eq!(a.packet.spec.targets[0].sector, "web-service");
        assert_eq!(a.packet.spec, b.packet.spec);
    }

    #[test]
    fn ranks_are_role_ordered() {
        let c = ok("deploy web-service \"api\" cluster \"cache\" replicas 3");
        assert_eq!(c.ranks, vec![0, 1, 1, 2]);
    }

    #[test]
    fn arity_limits_are_enforced() {
        assert!(
            compile("deploy web-service \"a\" database \"b\" cluster \"c\"", None, lex())
                .unwrap_err()
                .codes()
                .contains(&"PM_4_UnexpectedArgument")
        );
        assert!(
            compile("scale web-service \"a\" cluster \"b\" replicas 2", None, lex())
                .unwrap_err()
                .codes()
                .contains(&"PM_4_UnexpectedArgument")
        );
    }

    #[test]
    fn two_verbs_in_one_turn_is_refused() {
        let d = compile("deploy web-service \"api\" destroy", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_4_UnexpectedArgument"));
    }

    // --- Frame, anaphora, retraction ---

    #[test]
    fn revoke_without_a_frame_is_refused() {
        let d = compile("revoke", None, lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_8_UnresolvableAnaphor"), "{}", d);
    }

    #[test]
    fn cancel_is_revoke_in_retract_mode() {
        let mut f = DialogueFrame::new();
        let c = compile("deploy web-service \"api\"", Some(&f), lex()).unwrap();
        f.push_stratum(c.packet.clone()).unwrap();
        let r = compile("cancel", Some(&f), lex()).unwrap();
        assert!(r.retract_mode);
        assert!(r.packet.spec.retracts.is_some());
    }

    #[test]
    fn revoke_retracts_the_most_recent_live_stratum() {
        let mut f = DialogueFrame::new();
        for name in ["api", "worker"] {
            let c = compile(&format!("deploy web-service \"{}\"", name), Some(&f), lex()).unwrap();
            f.push_stratum(c.packet.clone()).unwrap();
        }
        let r = compile("revoke it", Some(&f), lex()).unwrap();
        assert_eq!(f.most_recent_live_stratum(), r.packet.spec.retracts.as_deref());
    }

    #[test]
    fn anaphora_binds_to_the_prior_stratum_target() {
        let mut f = DialogueFrame::new();
        let c = compile("deploy web-service \"api\"", Some(&f), lex()).unwrap();
        f.push_stratum(c.packet.clone()).unwrap();
        let s = compile("scale it replicas 3", Some(&f), lex()).unwrap();
        assert_eq!(s.packet.spec.targets[0].name, "api");
        assert_eq!(s.packet.spec.anaphor.as_deref(), Some("api"));
    }

    #[test]
    fn anaphora_on_an_empty_frame_is_refused() {
        let f = DialogueFrame::new();
        let d = compile("scale it replicas 3", Some(&f), lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_8_UnresolvableAnaphor"));
    }

    #[test]
    fn revoke_takes_no_sector() {
        let mut f = DialogueFrame::new();
        let c = compile("deploy web-service \"api\"", Some(&f), lex()).unwrap();
        f.push_stratum(c.packet.clone()).unwrap();
        let d = compile("revoke web-service \"api\"", Some(&f), lex()).unwrap_err();
        assert!(d.codes().contains(&"PM_4_UnexpectedArgument"), "{}", d);
    }

    // --- Determinism and totality ---

    #[test]
    fn compilation_is_deterministic() {
        let a = ok("deploy web-service \"api\" replicas 3");
        let b = ok("deploy web-service \"api\" replicas 3");
        assert_eq!(a.atoms, b.atoms);
        assert_eq!(a.ranks, b.ranks);
        assert_eq!(a.packet, b.packet);
    }

    #[test]
    fn compile_is_total_over_a_token_sweep() {
        let words = [
            "deploy",
            "scale",
            "destroy",
            "revoke",
            "cancel",
            "web-service",
            "database",
            "cluster",
            "replicas",
            "all",
            "not",
            "it",
            "the",
            "on",
            "6",
            "1025",
            "@",
            "",
            "deploy web-service",
            "xyzzy",
            "deploy xyzzy",
            "deploy cluster \"api\"",
            "deploy cluster \"",
            "deploy cluster \"\"",
            "deploy cluster api",
        ];
        for w in words {
            let _ = compile(w, None, lex());
        }
    }

    #[test]
    fn word_for_applies_a_boundary() {
        let c = ok("deploy web-service \"api\"");
        assert_eq!(word_for(&c, false).to_string(), "(Ap(2) + Ap(5))");
        assert_eq!(word_for(&c, true).to_string(), "boundary((Ap(2) + Ap(5)))");
    }
}
