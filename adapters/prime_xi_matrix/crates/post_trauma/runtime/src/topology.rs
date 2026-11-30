//! Bounded Topology, Mitosis, and Federation (ADR-PT-007).

use crate::core::{channel_count, AgentId, SEAT_CAP, SCALE};
use serde::{Deserialize, Serialize};

/// Bounded Node in the topology.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BoundedNode {
    pub id: u32,
    pub seats: Vec<AgentId>,
    pub parent: Option<u32>,
}

impl BoundedNode {
    pub fn new(id: u32, mut seats: Vec<AgentId>, parent: Option<u32>) -> Option<Self> {
        seats.sort();
        seats.dedup();
        if seats.len() > SEAT_CAP {
            return None;
        }
        Some(Self { id, seats, parent })
    }

    pub fn total_channels(&self) -> usize {
        channel_count(self.seats.len())
    }

    pub fn requires_mitosis_review(&self) -> bool {
        self.seats.len() >= 9
    }
}

/// Mitosis partition plan for a node.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MitosisPlan {
    pub parent_id: u32,
    pub left_id: u32,
    pub right_id: u32,
    pub left_seats: Vec<AgentId>,
    pub right_seats: Vec<AgentId>,
    pub external_steward: AgentId,
    pub recovery_days: u32,
}

impl MitosisPlan {
    pub fn validate(&self, parent: &BoundedNode) -> bool {
        if self.parent_id != parent.id {
            return false;
        }
        // Max 6 seats per daughter
        if self.left_seats.len() > 6 || self.right_seats.len() > 6 {
            return false;
        }
        if self.left_seats.is_empty() || self.right_seats.is_empty() {
            return false;
        }
        // Disjoint partition of parent
        for s in &self.left_seats {
            if self.right_seats.contains(s) || !parent.seats.contains(s) {
                return false;
            }
        }
        for s in &self.right_seats {
            if !parent.seats.contains(s) {
                return false;
            }
        }
        if self.left_seats.len() + self.right_seats.len() != parent.seats.len() {
            return false;
        }
        // Steward external to both daughters
        if self.left_seats.contains(&self.external_steward)
            || self.right_seats.contains(&self.external_steward)
        {
            return false;
        }
        // Recovery window at most 14 days
        if self.recovery_days > 14 {
            return false;
        }

        true
    }
}

/// Small-gain federation link between two nodes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct FederationLink {
    pub donor_id: u32,
    pub recipient_id: u32,
    pub rho_donor: u64, // Scaled spectral gain < 1.0
    pub rho_recipient: u64,
}

impl FederationLink {
    /// Small-gain theorem check: rho_fed = (rho_donor * rho_recipient) / SCALE < ONE.
    pub fn is_contractive(&self) -> bool {
        let prod = (self.rho_donor as u128) * (self.rho_recipient as u128);
        let rho_fed = (prod / (SCALE as u128)) as u64;
        rho_fed < SCALE
    }
}
