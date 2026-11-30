//! Core types, constants, and exact fixed-point arithmetic for Post-Trauma Physics.
//! Enforces ADR-PT-001 and ADR-PT-002 exact arithmetic invariants: no float proofs.

use serde::{Deserialize, Serialize};

/// Exact scale denominator: 10^6.
pub const SCALE: u64 = 1_000_000;
/// Scaled representation of unity 1.0.
pub const ONE: u64 = 1_000_000;
/// Minimum healthy capacity threshold E_min = 0.65.
pub const E_MIN: u64 = 650_000;
/// Mandatory capacity floor to prevent division by zero E_floor = 0.001.
pub const E_FLOOR: u64 = 1_000;
/// Maximum healthy curvature threshold kappa_max = 0.05.
pub const KAPPA_MAX: u64 = 50_000;
/// Maximum contractive coefficient c_max = 0.995.
pub const C_MAX: u64 = 995_000;
/// Maximum number of seats per bounded node.
pub const SEAT_CAP: usize = 12;

/// Agent identifier.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
pub struct AgentId(pub u32);

/// Directed channel between two distinct agents.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
pub struct Channel {
    pub source: AgentId,
    pub target: AgentId,
}

impl Channel {
    pub fn new(source: AgentId, target: AgentId) -> Option<Self> {
        if source == target {
            None
        } else {
            Some(Self { source, target })
        }
    }
}

/// Unordered triad of three distinct agents.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct Triad {
    pub a: AgentId,
    pub b: AgentId,
    pub c: AgentId,
}

impl Triad {
    pub fn new(a: AgentId, b: AgentId, c: AgentId) -> Option<Self> {
        if a != b && b != c && a != c {
            let mut v = [a, b, c];
            v.sort();
            Some(Self { a: v[0], b: v[1], c: v[2] })
        } else {
            None
        }
    }
}

/// Floor capacity to prevent division by zero: max(e, E_FLOOR).
#[inline]
pub fn floor_capacity(e: u64) -> u64 {
    e.max(E_FLOOR)
}

/// Capacity check: e >= E_MIN (0.65).
#[inline]
pub fn healthy_capacity_check(e: u64) -> bool {
    e >= E_MIN
}

/// Curvature check: k <= KAPPA_MAX (0.05).
#[inline]
pub fn healthy_curvature_check(k: u64) -> bool {
    k <= KAPPA_MAX
}

/// Complete interaction complex channel count: N * (N - 1) / 2.
pub fn channel_count(n: usize) -> usize {
    if n < 2 {
        0
    } else {
        n * (n - 1) / 2
    }
}

/// Capacity-weighted norm component: floor((|x| * SCALE) / max(E, E_FLOOR)).
pub fn weighted_component(x: u64, e: u64) -> u64 {
    let fl = floor_capacity(e);
    // x * SCALE / fl avoiding overflow where possible
    let num = (x as u128) * (SCALE as u128);
    (num / (fl as u128)) as u64
}

/// Interaction Complex over finite agents.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Complex {
    pub agents: Vec<AgentId>,
    pub channels: Vec<Channel>,
    pub triads: Vec<Triad>,
}

impl Complex {
    pub fn new(mut agents: Vec<AgentId>) -> Option<Self> {
        agents.sort();
        agents.dedup();
        if agents.len() > SEAT_CAP {
            return None;
        }

        let mut channels = Vec::new();
        for i in 0..agents.len() {
            for j in 0..agents.len() {
                if i != j {
                    channels.push(Channel {
                        source: agents[i],
                        target: agents[j],
                    });
                }
            }
        }

        let mut triads = Vec::new();
        for i in 0..agents.len() {
            for j in (i + 1)..agents.len() {
                for k in (j + 1)..agents.len() {
                    triads.push(Triad {
                        a: agents[i],
                        b: agents[j],
                        c: agents[k],
                    });
                }
            }
        }

        Some(Self {
            agents,
            channels,
            triads,
        })
    }

    pub fn is_well_formed(&self) -> bool {
        self.agents.len() <= SEAT_CAP
            && self.channels.iter().all(|c| {
                c.source != c.target
                    && self.agents.contains(&c.source)
                    && self.agents.contains(&c.target)
            })
            && self.triads.iter().all(|t| {
                t.a != t.b
                    && t.b != t.c
                    && t.a != t.c
                    && self.agents.contains(&t.a)
                    && self.agents.contains(&t.b)
                    && self.agents.contains(&t.c)
            })
    }
}
