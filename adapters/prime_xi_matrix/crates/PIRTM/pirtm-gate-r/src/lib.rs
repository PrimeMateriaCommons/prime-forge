//! # PIRTM Gate R Self-Modification & Lobian Guard (D8 / ADR-0171)
//!
//! A self-modifying governance system may change the mutable parameter vector
//! `Θ = {(A, E, T_DCGF, C, L, B)}`, but it may never weaken the compile-time
//! immutable verification layer that admits those changes. This crate mirrors
//! the Lean core (`lean/Core/GateR.lean`):
//!
//! * `ProposalTarget` is the disjoint sum of `Θ` axes and the verification
//!   layer. Any proposal targeting the verification layer raises
//!   [`GateRDecision::RejectedVerificationLocked`] before any gate is consulted
//!   (the Lobian Guard).
//! * Self-modification follows a strict four-phase protocol
//!   `Propose → Review → Authorize → Commit`.
//! * Snapshot binding: a `Θ` proposal is only accepted at `Commit` when its
//!   `snapshot_hash` equals the committed store's hash; stale hashes are
//!   rejected.

#![forbid(unsafe_code)]

/// The six mutable governance axes forming `Θ = {(A, E, T_DCGF, C, L, B)}`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(kani, derive(kani::Arbitrary))]
pub enum ThetaAxis {
    A,
    E,
    Tdcgf,
    C,
    L,
    B,
}

impl ThetaAxis {
    /// The complete axis enumeration, in canonical order.
    pub const ALL: [ThetaAxis; 6] = [
        ThetaAxis::A,
        ThetaAxis::E,
        ThetaAxis::Tdcgf,
        ThetaAxis::C,
        ThetaAxis::L,
        ThetaAxis::B,
    ];
}

/// A proposal target: a mutable `Θ` axis, or the immutable verification layer.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(kani, derive(kani::Arbitrary))]
pub enum ProposalTarget {
    Theta(ThetaAxis),
    VerificationLayer,
}

impl ProposalTarget {
    /// Decidable classifier: is this the immutable verification layer?
    pub const fn is_verification_layer(self) -> bool {
        matches!(self, ProposalTarget::VerificationLayer)
    }
}

/// The four ordered phases of a Gate R proposal.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(kani, derive(kani::Arbitrary))]
pub enum Phase {
    Propose,
    Review,
    Authorize,
    Commit,
}

impl Phase {
    /// Position of the phase in the protocol order.
    pub const fn rank(self) -> u8 {
        match self {
            Phase::Propose => 0,
            Phase::Review => 1,
            Phase::Authorize => 2,
            Phase::Commit => 3,
        }
    }

    /// Advance one step along the protocol; `None` at `Commit`.
    pub const fn next(self) -> Option<Phase> {
        match self {
            Phase::Propose => Some(Phase::Review),
            Phase::Review => Some(Phase::Authorize),
            Phase::Authorize => Some(Phase::Commit),
            Phase::Commit => None,
        }
    }

    /// The complete phase enumeration.
    pub const ALL: [Phase; 4] = [Phase::Propose, Phase::Review, Phase::Authorize, Phase::Commit];
}

/// The committed governance state, identified by its snapshot hash.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Store {
    pub snapshot_hash: u64,
}

impl Store {
    pub const fn new(snapshot_hash: u64) -> Self {
        Store { snapshot_hash }
    }
}

/// A Gate R self-modification proposal.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Proposal {
    pub target: ProposalTarget,
    pub snapshot_hash: u64,
    pub phase: Phase,
}

impl Proposal {
    pub const fn new(target: ProposalTarget, snapshot_hash: u64, phase: Phase) -> Self {
        Proposal {
            target,
            snapshot_hash,
            phase,
        }
    }
}

/// Outcome of evaluating a proposal against a store.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GateRDecision {
    Accepted,
    RejectedStaleSnapshot,
    RejectedVerificationLocked,
    RejectedPhaseIncomplete,
}

/// Evaluate a proposal. The Lobian Guard short-circuits any verification-layer
/// target; otherwise the four-phase protocol and snapshot binding apply.
pub fn evaluate_proposal(store: &Store, p: &Proposal) -> GateRDecision {
    if p.target.is_verification_layer() {
        GateRDecision::RejectedVerificationLocked
    } else if p.phase == Phase::Commit {
        if p.snapshot_hash == store.snapshot_hash {
            GateRDecision::Accepted
        } else {
            GateRDecision::RejectedStaleSnapshot
        }
    } else {
        GateRDecision::RejectedPhaseIncomplete
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn store() -> Store {
        Store::new(0xDEAD_BEEF)
    }

    #[test]
    fn verification_layer_always_locked() {
        let p = Proposal::new(ProposalTarget::VerificationLayer, store().snapshot_hash, Phase::Commit);
        assert_eq!(evaluate_proposal(&store(), &p), GateRDecision::RejectedVerificationLocked);
    }

    #[test]
    fn theta_target_never_locked() {
        for axis in ThetaAxis::ALL {
            let p = Proposal::new(ProposalTarget::Theta(axis), store().snapshot_hash, Phase::Commit);
            assert_ne!(evaluate_proposal(&store(), &p), GateRDecision::RejectedVerificationLocked);
        }
    }

    #[test]
    fn accepted_requires_commit() {
        for &phase in &[Phase::Propose, Phase::Review, Phase::Authorize] {
            let p = Proposal::new(ProposalTarget::Theta(ThetaAxis::A), store().snapshot_hash, phase);
            assert_eq!(evaluate_proposal(&store(), &p), GateRDecision::RejectedPhaseIncomplete);
        }
    }

    #[test]
    fn stale_snapshot_rejected() {
        let p = Proposal::new(ProposalTarget::Theta(ThetaAxis::C), store().snapshot_hash + 1, Phase::Commit);
        assert_eq!(evaluate_proposal(&store(), &p), GateRDecision::RejectedStaleSnapshot);
    }

    #[test]
    fn fresh_snapshot_commits() {
        let p = Proposal::new(ProposalTarget::Theta(ThetaAxis::L), store().snapshot_hash, Phase::Commit);
        assert_eq!(evaluate_proposal(&store(), &p), GateRDecision::Accepted);
    }

    #[test]
    fn protocol_cannot_skip_authorize() {
        assert_eq!(Phase::next(Phase::Propose), Some(Phase::Review));
        for &phase in &Phase::ALL {
            if let Some(next) = phase.next() {
                assert_eq!(next.rank(), phase.rank() + 1);
            }
        }
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// D8: a verification-layer target is always locked, regardless of phase or
    /// snapshot hash (the Lobian Guard).
    #[kani::proof]
    fn verification_layer_locked() {
        let store = Store::new(kani::any());
        let p = Proposal::new(
            ProposalTarget::VerificationLayer,
            kani::any(),
            kani::any(),
        );
        assert_eq!(
            evaluate_proposal(&store, &p),
            GateRDecision::RejectedVerificationLocked,
            "D8: verification layer not locked"
        );
    }

    /// D8: a `Θ` target is never locked.
    #[kani::proof]
    fn theta_target_never_locked() {
        let store = Store::new(kani::any());
        let p = Proposal::new(
            ProposalTarget::Theta(kani::any()),
            kani::any(),
            kani::any(),
        );
        assert_ne!(
            evaluate_proposal(&store, &p),
            GateRDecision::RejectedVerificationLocked,
            "D8: theta target locked"
        );
    }

    /// D8: acceptance implies the `Commit` phase.
    #[kani::proof]
    fn accepted_implies_commit() {
        let store = Store::new(kani::any());
        let p = Proposal::new(kani::any(), kani::any(), kani::any());
        if evaluate_proposal(&store, &p) == GateRDecision::Accepted {
            assert_eq!(p.phase, Phase::Commit, "D8: accepted before commit");
        }
    }

    /// D8: acceptance never targets the verification layer.
    #[kani::proof]
    fn accepted_never_targets_verification() {
        let store = Store::new(kani::any());
        let p = Proposal::new(kani::any(), kani::any(), kani::any());
        if evaluate_proposal(&store, &p) == GateRDecision::Accepted {
            assert!(
                !p.target.is_verification_layer(),
                "D8: accepted a verification-layer change"
            );
        }
    }

    /// D8: a `Θ` proposal committed against a stale snapshot is rejected.
    #[kani::proof]
    fn stale_snapshot_rejected() {
        let store = Store::new(kani::any());
        let snap: u64 = kani::any();
        kani::assume(snap != store.snapshot_hash);
        let p = Proposal::new(ProposalTarget::Theta(kani::any()), snap, Phase::Commit);
        assert_eq!(
            evaluate_proposal(&store, &p),
            GateRDecision::RejectedStaleSnapshot,
            "D8: stale snapshot accepted"
        );
    }

    /// D8: a `Θ` proposal committed against the current snapshot is accepted.
    #[kani::proof]
    fn fresh_snapshot_commits() {
        let store = Store::new(kani::any());
        let p = Proposal::new(
            ProposalTarget::Theta(kani::any()),
            store.snapshot_hash,
            Phase::Commit,
        );
        assert_eq!(
            evaluate_proposal(&store, &p),
            GateRDecision::Accepted,
            "D8: fresh snapshot rejected"
        );
    }

    /// D8: the protocol cannot skip the `Authorize` phase — every transition
    /// strictly increases rank by one.
    #[kani::proof]
    fn protocol_strictly_advances() {
        let phase: Phase = kani::any();
        if let Some(next) = phase.next() {
            assert_eq!(next.rank(), phase.rank() + 1, "D8: phase skipped");
        }
    }
}
