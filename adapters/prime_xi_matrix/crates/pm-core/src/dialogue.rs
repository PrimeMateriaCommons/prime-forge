//! `DialogueFrame`: multi-turn context as a stack of nested strata.
//!
//! Three things the roadmap specifies and the prototype did not implement:
//!
//! * **Stratum nesting.** Each accepted turn pushes a new stratum. The frame
//!   enforces a depth budget, so a conversation cannot grow without bound.
//! * **Anaphora resolution.** The token `it` binds to the primary target of
//!   the immediately preceding *live* stratum. Binding is algebraic. It is not
//!   a guess and it is not a model call.
//! * **Revocation algebra.** `revoke` (Ap(19)) flips the parser into Retract
//!   mode, neutralises the named stratum, and pops the effective context. There
//!   is no negation operator anywhere in the system, so a retracted stratum is
//!   not "un-true"; it is removed from the frame and its effects do not carry.
//!
//! The frame is the only mutable state in the transducer. It performs no I/O.

use crate::diagnostics::{Code, Diagnostic, Diagnostics};
use crate::packet::ClaimPacket;
use serde::{Deserialize, Serialize};

/// Nesting budget, matching the published L0_05 table.
pub const MAX_FRAME_DEPTH: usize = 100;

/// A stratum as it sits in the frame.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Stratum {
    /// Monotonic identifier. `S0` is the root.
    pub id: String,
    /// The packet this stratum was compiled from.
    pub packet: ClaimPacket,
    /// True until a `revoke` names this stratum.
    pub live: bool,
    /// Stratum that was live when this one was pushed.
    pub parent: Option<String>,
}

/// A conversation frame. The only mutable state in the transducer.
///
/// Serialisable so that a single-shot CLI invocation can carry framing between
/// calls. The serialised form is a data structure, not an instruction channel:
/// the only fields it can carry are strata that already compiled to packets.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct DialogueFrame {
    strata: Vec<Stratum>,
}

impl DialogueFrame {
    /// An empty frame.
    pub fn new() -> Self {
        DialogueFrame { strata: Vec::new() }
    }

    /// Every stratum, live and retracted, in push order.
    pub fn strata(&self) -> &[Stratum] {
        &self.strata
    }

    /// Live strata, in push order. Double-ended so callers can reach the most
    /// recent live stratum without copying.
    pub fn live_strata(&self) -> impl DoubleEndedIterator<Item = &Stratum> {
        self.strata.iter().filter(|s| s.live)
    }

    /// Effective nesting depth: the number of live strata.
    pub fn depth(&self) -> u32 {
        self.live_strata().count() as u32
    }

    /// Identifier of the live stratum the compiler is currently situated under.
    ///
    /// This is a provenance field, so it names a stratum that is still live, not
    /// merely the last one recorded. After a retraction the effective context
    /// depth is 0, so this is `S0` again rather than a dead tombstone.
    pub fn current_stratum_id(&self) -> &str {
        self.most_recent_live_stratum().unwrap_or("S0")
    }

    /// The most recent live stratum's identifier, if any.
    pub fn most_recent_live_stratum(&self) -> Option<&str> {
        self.live_strata().next_back().map(|s| s.id.as_str())
    }

    /// The most recent live stratum.
    pub fn most_recent_live(&self) -> Option<&Stratum> {
        self.live_strata().next_back()
    }

    /// Resolve the anaphor `it` to `(target name, stratum id)` of the most
    /// recent live stratum that has a target. Retraction is respected: a
    /// retracted stratum cannot be the antecedent.
    pub fn resolve_anaphor(&self) -> Option<(String, String)> {
        let s = self.live_strata().rev().find(|s| !s.packet.spec.targets.is_empty())?;
        let t = s.packet.spec.targets.first()?;
        Some((t.name.clone(), s.id.clone()))
    }

    /// Push a new stratum. Refused at the depth budget.
    pub fn push_stratum(&mut self, packet: ClaimPacket) -> Result<String, Diagnostics> {
        if self.depth() as usize >= MAX_FRAME_DEPTH {
            return Err(Diagnostics::one(Code::L0_05_MaxDepthExceeded.diagnostic(format!(
                "frame depth {} is at the budget of {}",
                self.depth(),
                MAX_FRAME_DEPTH
            ))));
        }
        let id = format!("S{}", self.strata.len());
        let parent = self.most_recent_live_stratum().map(|s| s.to_string());
        self.strata.push(Stratum {
            id: id.clone(),
            packet,
            live: true,
            parent,
        });
        Ok(id)
    }

    /// Neutralise the named stratum and every stratum above it.
    ///
    /// Popping the whole tail is deliberate: a stratum compiled against a
    /// retracted antecedent is not independently valid, so it goes with it.
    /// Strata below the target survive, because they were not compiled against
    /// it and remain independently valid.
    ///
    /// Note on the roadmap: line 62 says a revocation "reset[s] the effective
    /// context depth to 0". That sentence and this rule agree only when the
    /// target is the root, which is the roadmap's own two-stratum example. They
    /// diverge at three or more strata. This tail-pop reading is the one
    /// implemented: it destroys the least state, and it keeps `Spec::retracts`
    /// load-bearing. See ADR-PM-AGENT-020.
    ///
    /// Returns the identifiers that were neutralised.
    pub fn retract(&mut self, stratum_id: &str) -> Result<Vec<String>, Diagnostic> {
        let Some(idx) = self.strata.iter().position(|s| s.id == stratum_id) else {
            return Err(
                Code::PM_7_UnknownRetractionTarget.diagnostic(format!("stratum '{}' is not in the frame", stratum_id))
            );
        };
        if !self.strata[idx].live {
            return Err(
                Code::PM_7_UnknownRetractionTarget.diagnostic(format!("stratum '{}' is already retracted", stratum_id))
            );
        }
        let mut retracted = Vec::new();
        for s in self.strata.iter_mut().skip(idx) {
            if s.live {
                s.live = false;
                retracted.push(s.id.clone());
            }
        }
        Ok(retracted)
    }

    /// Record a revocation as a tombstone stratum.
    ///
    /// The tombstone is pushed so the frame remains a faithful history: the act
    /// of retracting is itself a recorded stratum. It is never live, so it does
    /// not count toward [`Self::depth`], cannot become the antecedent of
    /// [`Self::resolve_anaphor`], and cannot be pushed onto by a later stratum.
    /// The `parent` link is `None` because the effective context depth was reset
    /// to 0 by the retraction.
    ///
    /// Call this only after [`Self::retract`] has succeeded for the same target.
    /// Returns the tombstone's identifier.
    pub fn record_retraction(&mut self, packet: ClaimPacket) -> String {
        let id = format!("S{}", self.strata.len());
        self.strata.push(Stratum {
            id: id.clone(),
            packet,
            live: false,
            parent: None,
        });
        id
    }

    /// Look up a stratum by identifier.
    pub fn stratum(&self, id: &str) -> Option<&Stratum> {
        self.strata.iter().find(|s| s.id == id)
    }

    /// True when no live stratum remains. The transducer's stopping condition.
    pub fn is_empty(&self) -> bool {
        self.depth() == 0
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::packet::{Operator, Source, Spec};

    fn packet(op: Operator, target: Option<&str>) -> ClaimPacket {
        let targets = target
            .map(|t| {
                vec![crate::packet::Target {
                    sector: "web-service".into(),
                    name: t.into(),
                }]
            })
            .unwrap_or_default();
        ClaimPacket {
            spec: Spec {
                operator: op,
                targets,
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "test".into(),
                frame: None,
            },
        }
    }

    #[test]
    fn a_new_frame_is_empty() {
        let f = DialogueFrame::new();
        assert!(f.is_empty());
        assert_eq!(f.depth(), 0);
        assert_eq!(f.current_stratum_id(), "S0");
    }

    #[test]
    fn pushing_assigns_sequential_ids() {
        let mut f = DialogueFrame::new();
        assert_eq!(f.push_stratum(packet(Operator::Deploy, Some("api"))).unwrap(), "S0");
        assert_eq!(f.push_stratum(packet(Operator::Deploy, Some("worker"))).unwrap(), "S1");
        assert_eq!(f.current_stratum_id(), "S1");
        assert_eq!(f.depth(), 2);
    }

    #[test]
    fn anaphora_binds_to_the_most_recent_live_target() {
        let mut f = DialogueFrame::new();
        f.push_stratum(packet(Operator::Deploy, Some("api"))).unwrap();
        f.push_stratum(packet(Operator::Deploy, Some("worker"))).unwrap();
        assert_eq!(f.resolve_anaphor().unwrap(), ("worker".to_string(), "S1".to_string()));
    }

    #[test]
    fn retraction_neutralises_the_tail() {
        let mut f = DialogueFrame::new();
        f.push_stratum(packet(Operator::Deploy, Some("api"))).unwrap();
        f.push_stratum(packet(Operator::Deploy, Some("worker"))).unwrap();
        let r = f.retract("S0").unwrap();
        assert_eq!(r, vec!["S0".to_string(), "S1".to_string()]);
        assert!(f.is_empty());
    }

    #[test]
    fn retraction_of_a_non_existent_stratum_is_refused() {
        let mut f = DialogueFrame::new();
        let e = f.retract("S9").unwrap_err();
        assert_eq!(e.code, "PM_7_UnknownRetractionTarget");
    }

    #[test]
    fn double_retraction_is_refused() {
        let mut f = DialogueFrame::new();
        f.push_stratum(packet(Operator::Deploy, Some("api"))).unwrap();
        f.retract("S0").unwrap();
        let e = f.retract("S0").unwrap_err();
        assert_eq!(e.code, "PM_7_UnknownRetractionTarget");
    }

    #[test]
    fn a_retracted_stratum_cannot_be_an_anaphor_antecedent() {
        let mut f = DialogueFrame::new();
        f.push_stratum(packet(Operator::Deploy, Some("api"))).unwrap();
        assert_eq!(f.resolve_anaphor().unwrap().0, "api");
        f.retract("S0").unwrap();
        assert_eq!(f.resolve_anaphor(), None);
    }

    #[test]
    fn the_depth_budget_is_enforced() {
        let mut f = DialogueFrame::new();
        for _ in 0..MAX_FRAME_DEPTH {
            f.push_stratum(packet(Operator::Deploy, Some("x"))).unwrap();
        }
        let e = f.push_stratum(packet(Operator::Deploy, Some("x"))).unwrap_err();
        assert_eq!(e.codes(), vec!["L0_05_MaxDepthExceeded"]);
    }

    #[test]
    fn parent_links_are_recorded() {
        let mut f = DialogueFrame::new();
        f.push_stratum(packet(Operator::Deploy, Some("api"))).unwrap();
        f.push_stratum(packet(Operator::Deploy, Some("worker"))).unwrap();
        assert_eq!(f.stratum("S0").unwrap().parent, None);
        assert_eq!(f.stratum("S1").unwrap().parent.as_deref(), Some("S0"));
    }

    #[test]
    fn retracting_a_middle_stratum_keeps_earlier_ones_live() {
        let mut f = DialogueFrame::new();
        f.push_stratum(packet(Operator::Deploy, Some("a"))).unwrap();
        f.push_stratum(packet(Operator::Deploy, Some("b"))).unwrap();
        f.push_stratum(packet(Operator::Deploy, Some("c"))).unwrap();
        let r = f.retract("S1").unwrap();
        assert_eq!(r, vec!["S1".to_string(), "S2".to_string()]);
        assert_eq!(f.depth(), 1);
        assert_eq!(f.most_recent_live_stratum(), Some("S0"));
    }
}
