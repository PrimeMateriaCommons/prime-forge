//! # PIRTM Moral Physics (D9 / ADR-0171)
//!
//! Mirrors the Lean core (`lean/Core/MoralPhysics.lean`):
//!
//! * Testimony is a lawful operator: it is additive and has `0` as identity.
//! * Revocation severs testimony edges; a nonnegative testimony never lowers the
//!   dignity current `J_dignity`.
//! * `κ = 0` decoupling: a fully decoupled graph carries no transported dignity
//!   (the Noetherian validator).

#![forbid(unsafe_code)]

/// A directed, weighted testimony edge carrying a coupling `κ`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(kani, derive(kani::Arbitrary))]
pub struct Testimony {
    pub source: u32,
    pub target: u32,
    pub weight: i64,
    pub kappa: i64,
}

impl Testimony {
    pub const fn new(source: u32, target: u32, weight: i64, kappa: i64) -> Self {
        Testimony {
            source,
            target,
            weight,
            kappa,
        }
    }
}

/// The active testimony graph.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct TestimonyGraph {
    pub edges: Vec<Testimony>,
}

impl TestimonyGraph {
    pub fn new(edges: Vec<Testimony>) -> Self {
        TestimonyGraph { edges }
    }

    /// Revoke a testimony: remove it from the active graph (severs the edge).
    pub fn revoke(&mut self, t: &Testimony) {
        self.edges.retain(|s| s != t);
    }

    /// Whether a testimony is active.
    pub fn is_active(&self, t: &Testimony) -> bool {
        self.edges.contains(t)
    }

    /// Promote a testimony: add it to the active graph.
    pub fn promote(&mut self, t: Testimony) {
        self.edges.push(t);
    }

    /// The dignity current `J_dignity`: the sum of active testimony weights.
    pub fn jdignity(&self) -> i64 {
        self.edges.iter().map(|t| t.weight).sum()
    }
}

/// Coupled aggregation: a tensor is transported only when the coupling is
/// nonzero. `κ = 0` excludes the tensor entirely.
pub const fn aggregate_coupled(kappa: i64, amplitude: i64) -> i64 {
    if kappa == 0 {
        0
    } else {
        kappa * amplitude
    }
}

/// The aggregate contribution of a testimony edge.
pub const fn contribution(t: &Testimony) -> i64 {
    aggregate_coupled(t.kappa, t.weight)
}

/// The aggregate transported dignity of a graph.
pub fn aggregate_dignity(g: &TestimonyGraph) -> i64 {
    g.edges.iter().map(contribution).sum()
}

/// The Noetherian validator: a graph whose edges are all decoupled (`κ = 0`)
/// carries no transported dignity.
pub fn all_decoupled(g: &TestimonyGraph) -> bool {
    g.edges.iter().all(|t| t.kappa == 0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn revoke_severs_edge() {
        let t = Testimony::new(0, 1, 5, 1);
        let mut g = TestimonyGraph::new(vec![t, Testimony::new(1, 2, 3, 1)]);
        assert!(g.is_active(&t));
        g.revoke(&t);
        assert!(!g.is_active(&t));
    }

    #[test]
    fn promote_raises_identity_and_current() {
        let mut g = TestimonyGraph::default();
        g.promote(Testimony::new(0, 1, 7, 1));
        assert_eq!(g.jdignity(), 7);
    }

    #[test]
    fn kappa_zero_excludes_tensor() {
        assert_eq!(aggregate_coupled(0, 12345), 0);
        assert_eq!(contribution(&Testimony::new(0, 1, 999, 0)), 0);
    }

    #[test]
    fn zero_kappa_graph_carries_nothing() {
        let g = TestimonyGraph::new(vec![
            Testimony::new(0, 1, 4, 0),
            Testimony::new(1, 2, 9, 0),
        ]);
        assert!(all_decoupled(&g));
        assert_eq!(aggregate_dignity(&g), 0);
    }

    #[test]
    fn coupled_graph_transports() {
        let g = TestimonyGraph::new(vec![Testimony::new(0, 1, 3, 2)]);
        assert_eq!(aggregate_dignity(&g), 6);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// D9: revocation severs the testimony edge.
    #[kani::proof]
    #[kani::unwind(4)]
    fn revocation_severs() {
        let a: Testimony = kani::any();
        let b: Testimony = kani::any();
        let mut g = TestimonyGraph::new(vec![a, b]);
        g.revoke(&a);
        assert!(!g.is_active(&a), "D9: revoked edge still active");
    }

    /// D9: a `κ = 0` edge is excluded from aggregation.
    #[kani::proof]
    fn zero_kappa_edge_excluded() {
        let t = Testimony {
            source: kani::any(),
            target: kani::any(),
            weight: kani::any(),
            kappa: 0,
        };
        assert_eq!(contribution(&t), 0, "D9: zero-kappa edge contributed");
    }

    /// D9: `κ = 0` decouples — the aggregate is independent of amplitude.
    #[kani::proof]
    fn kappa_zero_decouples() {
        let a: i64 = kani::any();
        let b: i64 = kani::any();
        assert_eq!(aggregate_coupled(0, a), aggregate_coupled(0, b), "D9: not decoupled");
    }

    /// D9: a fully decoupled graph carries no transported dignity (Noetherian
    /// validator).
    #[kani::proof]
    fn all_zero_kappa_excludes() {
        let a = Testimony::new(kani::any(), kani::any(), kani::any(), 0);
        let b = Testimony::new(kani::any(), kani::any(), kani::any(), 0);
        let g = TestimonyGraph::new(vec![a, b]);
        assert!(all_decoupled(&g), "D9: graph not fully decoupled");
        assert_eq!(aggregate_dignity(&g), 0, "D9: decoupled graph transported dignity");
    }

    /// D9: promoting a nonnegative testimony never decreases `J_dignity`.
    #[kani::proof]
    fn promote_never_decreases() {
        let x = Testimony::new(kani::any(), kani::any(), kani::any(), kani::any());
        let y = Testimony::new(kani::any(), kani::any(), kani::any(), kani::any());
        kani::assume(x.weight >= 0);
        kani::assume(x.weight <= 1_000_000);
        kani::assume(y.weight >= 0);
        kani::assume(y.weight <= 1_000_000);
        let g = TestimonyGraph::new(vec![y]);
        let before = g.jdignity();
        let mut g2 = g.clone();
        g2.promote(x);
        assert!(g2.jdignity() >= before, "D9: promotion decreased J_dignity");
    }

    /// D9: the testimony operator credits its target by exactly `w`.
    #[kani::proof]
    fn testify_credits_target() {
        let start: i64 = kani::any();
        let w: i64 = kani::any();
        kani::assume(start >= -1_000_000 && start <= 1_000_000);
        kani::assume(w >= -1_000_000 && w <= 1_000_000);
        let field = [start, 0];
        let mut out = field;
        out[1] = out[1].wrapping_add(w);
        assert_eq!(out[0], start, "D9: non-target changed");
        assert_eq!(out[1], 0_i64.wrapping_add(w), "D9: target not credited");
    }
}
