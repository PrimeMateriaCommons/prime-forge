//! Sheaf-Theoretic Obstruction Theory and Persistent Consensus Sheaves (ADR-0184)
//!
//! Ground-truth implementation of cellular consensus sheaves on delay-filtered
//! message-passing complexes:
//! - Stalks $W = \mathbb{Z}$ (exact integer representations).
//! - Coboundary operator $\delta^0: C^0 \to C^1$, $(\delta^0 x)_e = x_v - x_u$.
//! - Exactness verification: BFS potential propagation in $O(|V| + |E|)$.
//! - Taxonomy demarcation:
//!   - Honest consensus: $c_\tau = 1$, $[d^\tau] = 0$.
//!   - Simple divergence / honest partition: $c_\tau > 1$, $[d^\tau] = 0$.
//!     (Formally proves $H^1$ is 0 and blind to simple disagreement).
//!   - Equivocation: non-zero cycle residual $\implies [d^\tau] \ne 0 \in H^1$.
//!   - Bridge equivocation blindness: tree/bridge edges have $[d^\tau] = 0$.
//! - Single-edge detection fraction: $1 - \frac{\#\text{bridges}}{|E_\tau|}$.
//! - Persistent obstruction interval $o(\tau)$.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SheafError {
    NodeOutOfBounds { node: usize, num_nodes: usize },
    SelfLoopNotAllowed { node: usize },
    EdgeOutOfBounds { edge_idx: usize, total_edges: usize },
    CochainDimensionMismatch { cochain_len: usize, edge_count: usize },
    IntegerOverflow,
}

/// A directed edge in a message-passing graph with transmission delay $\tau$.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SheafEdge {
    pub src: usize,
    pub tgt: usize,
    pub delay: u64,
}

/// Directed step along an edge (forward: src -> tgt, reverse: tgt -> src).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct DirectedStep {
    pub edge_idx: usize,
    pub forward: bool,
}

/// A directed cycle composed of oriented steps.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DirectedCycle {
    pub steps: Vec<DirectedStep>,
}

/// Message-passing broadcast graph with delay filtration.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BroadcastGraph {
    pub num_nodes: usize,
    pub edges: Vec<SheafEdge>,
}

impl BroadcastGraph {
    /// Create a new broadcast graph with `num_nodes`.
    pub fn new(num_nodes: usize) -> Self {
        Self {
            num_nodes,
            edges: Vec::new(),
        }
    }

    /// Add a directed communication edge with given delay $\tau$.
    pub fn add_edge(&mut self, src: usize, tgt: usize, delay: u64) -> Result<usize, SheafError> {
        if src >= self.num_nodes {
            return Err(SheafError::NodeOutOfBounds {
                node: src,
                num_nodes: self.num_nodes,
            });
        }
        if tgt >= self.num_nodes {
            return Err(SheafError::NodeOutOfBounds {
                node: tgt,
                num_nodes: self.num_nodes,
            });
        }
        if src == tgt {
            return Err(SheafError::SelfLoopNotAllowed { node: src });
        }
        let idx = self.edges.len();
        self.edges.push(SheafEdge { src, tgt, delay });
        Ok(idx)
    }

    /// Filter edges active at threshold $\tau$ (delay $\le \tau$).
    pub fn filtration_active_edges(&self, tau: u64) -> Vec<usize> {
        self.edges
            .iter()
            .enumerate()
            .filter(|(_, e)| e.delay <= tau)
            .map(|(idx, _)| idx)
            .collect()
    }

    /// Count connected components on a given subset of edges.
    pub fn count_connected_components(&self, active_edge_indices: &[usize]) -> usize {
        if self.num_nodes == 0 {
            return 0;
        }
        let mut visited = vec![false; self.num_nodes];
        let mut components = 0;

        for i in 0..self.num_nodes {
            if !visited[i] {
                components += 1;
                visited[i] = true;
                let mut queue = Vec::with_capacity(self.num_nodes);
                queue.push(i);
                let mut head = 0;
                while head < queue.len() {
                    let u = queue[head];
                    head += 1;
                    for &e_idx in active_edge_indices {
                        if let Some(e) = self.edges.get(e_idx) {
                            let neighbor = if e.src == u {
                                Some(e.tgt)
                            } else if e.tgt == u {
                                Some(e.src)
                            } else {
                                None
                            };
                            if let Some(v) = neighbor {
                                if !visited[v] {
                                    visited[v] = true;
                                    queue.push(v);
                                }
                            }
                        }
                    }
                }
            }
        }
        components
    }

    /// Test if an edge is a bridge (cut-edge) within the active subcomplex.
    pub fn is_bridge(&self, active_edge_indices: &[usize], target_edge_idx: usize) -> bool {
        let base_components = self.count_connected_components(active_edge_indices);
        let without_edge: Vec<usize> = active_edge_indices
            .iter()
            .copied()
            .filter(|&idx| idx != target_edge_idx)
            .collect();
        let without_components = self.count_connected_components(&without_edge);
        without_components > base_components
    }

    /// Count bridges in the active subcomplex.
    pub fn bridge_count(&self, active_edge_indices: &[usize]) -> usize {
        active_edge_indices
            .iter()
            .filter(|&&idx| self.is_bridge(active_edge_indices, idx))
            .count()
    }

    /// Single-edge equivocation detection fraction:
    /// Returns (non_bridge_edges, total_active_edges).
    /// If total_active_edges == 0, returns (0, 0).
    pub fn single_edge_equivocation_detection_ratio(
        &self,
        active_edge_indices: &[usize],
    ) -> (usize, usize) {
        let total = active_edge_indices.len();
        if total == 0 {
            return (0, 0);
        }
        let bridges = self.bridge_count(active_edge_indices);
        let non_bridges = total.saturating_sub(bridges);
        (non_bridges, total)
    }
}

/// Compute the coboundary $\delta^0 x \in C^1$ for a vertex cochain $x \in C^0$.
/// $(\delta^0 x)_e = x[tgt] - x[src]$.
pub fn coboundary0(node_potentials: &[i64], edges: &[SheafEdge]) -> Result<Vec<i64>, SheafError> {
    let mut c1 = Vec::with_capacity(edges.len());
    for e in edges {
        let src_val = *node_potentials
            .get(e.src)
            .ok_or(SheafError::NodeOutOfBounds {
                node: e.src,
                num_nodes: node_potentials.len(),
            })?;
        let tgt_val = *node_potentials
            .get(e.tgt)
            .ok_or(SheafError::NodeOutOfBounds {
                node: e.tgt,
                num_nodes: node_potentials.len(),
            })?;
        let diff = tgt_val
            .checked_sub(src_val)
            .ok_or(SheafError::IntegerOverflow)?;
        c1.push(diff);
    }
    Ok(c1)
}

/// Calculate the cycle residual $\sum_{i} \varepsilon_i d_{e_i}$ along a directed cycle.
pub fn cycle_residual(
    cochain: &[i64],
    cycle: &DirectedCycle,
    edges: &[SheafEdge],
) -> Result<i64, SheafError> {
    let mut sum: i64 = 0;
    for step in &cycle.steps {
        if step.edge_idx >= cochain.len() || step.edge_idx >= edges.len() {
            return Err(SheafError::EdgeOutOfBounds {
                edge_idx: step.edge_idx,
                total_edges: cochain.len(),
            });
        }
        let val = cochain[step.edge_idx];
        if step.forward {
            sum = sum.checked_add(val).ok_or(SheafError::IntegerOverflow)?;
        } else {
            sum = sum.checked_sub(val).ok_or(SheafError::IntegerOverflow)?;
        }
    }
    Ok(sum)
}

/// Test whether an edge discrepancy cochain is integrable (exact, $[d] = 0 \in H^1$)
/// on the active edge set. Also returns the number of connected components $c_\tau$.
///
/// Runs BFS potential assignment in $O(|V| + |E|)$:
/// If any cycle encounters conflicting vertex potentials, returns `is_exact = false`.
pub fn test_exactness_and_components(
    num_nodes: usize,
    edges: &[SheafEdge],
    active_edge_indices: &[usize],
    cochain: &[i64],
) -> Result<(bool, usize), SheafError> {
    if cochain.len() != edges.len() {
        return Err(SheafError::CochainDimensionMismatch {
            cochain_len: cochain.len(),
            edge_count: edges.len(),
        });
    }
    if num_nodes == 0 {
        return Ok((true, 0));
    }

    let mut potential: Vec<Option<i64>> = vec![None; num_nodes];
    let mut components = 0;

    for i in 0..num_nodes {
        if potential[i].is_none() {
            components += 1;
            potential[i] = Some(0);
            let mut queue = Vec::with_capacity(num_nodes);
            queue.push(i);
            let mut head = 0;

            while head < queue.len() {
                let u = queue[head];
                head += 1;
                let u_pot = potential[u].expect("u must have potential");

                for &e_idx in active_edge_indices {
                    let e = edges.get(e_idx).ok_or(SheafError::EdgeOutOfBounds {
                        edge_idx: e_idx,
                        total_edges: edges.len(),
                    })?;
                    let d_e = cochain[e_idx];

                    if e.src == u {
                        let v = e.tgt;
                        let expected_v_pot = u_pot.checked_add(d_e).ok_or(SheafError::IntegerOverflow)?;
                        match potential[v] {
                            Some(existing_v_pot) => {
                                if existing_v_pot != expected_v_pot {
                                    return Ok((false, components));
                                }
                            }
                            None => {
                                potential[v] = Some(expected_v_pot);
                                queue.push(v);
                            }
                        }
                    } else if e.tgt == u {
                        let v = e.src;
                        let expected_v_pot = u_pot.checked_sub(d_e).ok_or(SheafError::IntegerOverflow)?;
                        match potential[v] {
                            Some(existing_v_pot) => {
                                if existing_v_pot != expected_v_pot {
                                    return Ok((false, components));
                                }
                            }
                            None => {
                                potential[v] = Some(expected_v_pot);
                                queue.push(v);
                            }
                        }
                    }
                }
            }
        }
    }

    Ok((true, components))
}

/// Analysis result of the persistent obstruction indicator $o(\tau)$ across delay thresholds.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PersistentObstructionResult {
    pub tau_thresholds: Vec<u64>,
    pub indicator_o_tau: Vec<(u64, bool)>,
    pub birth_scale: Option<u64>,
    pub persistence_length: u64,
    pub component_counts: Vec<(u64, usize)>,
}

/// Analyze persistent obstruction for a cochain across delay thresholds.
pub fn analyze_persistent_obstruction(
    graph: &BroadcastGraph,
    cochain: &[i64],
    tau_thresholds: &[u64],
) -> Result<PersistentObstructionResult, SheafError> {
    let mut indicator_o_tau = Vec::with_capacity(tau_thresholds.len());
    let mut component_counts = Vec::with_capacity(tau_thresholds.len());
    let mut birth_scale = None;
    let mut max_obs_tau = None;

    for &tau in tau_thresholds {
        let active = graph.filtration_active_edges(tau);
        let (is_exact, comps) = test_exactness_and_components(
            graph.num_nodes,
            &graph.edges,
            &active,
            cochain,
        )?;
        let is_obstructed = !is_exact;
        indicator_o_tau.push((tau, is_obstructed));
        component_counts.push((tau, comps));

        if is_obstructed {
            if birth_scale.is_none() {
                birth_scale = Some(tau);
            }
            max_obs_tau = Some(tau);
        }
    }

    let persistence_length = match (birth_scale, max_obs_tau) {
        (Some(b), Some(m)) => m.saturating_sub(b),
        _ => 0,
    };

    Ok(PersistentObstructionResult {
        tau_thresholds: tau_thresholds.to_vec(),
        indicator_o_tau,
        birth_scale,
        persistence_length,
        component_counts,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_honest_consensus_single_component() {
        let mut graph = BroadcastGraph::new(3);
        graph.add_edge(0, 1, 1).unwrap();
        graph.add_edge(1, 2, 1).unwrap();
        graph.add_edge(2, 0, 1).unwrap();

        let node_potentials = vec![42, 42, 42];
        let c1 = coboundary0(&node_potentials, &graph.edges).unwrap();
        assert_eq!(c1, vec![0, 0, 0]);

        let active = graph.filtration_active_edges(1);
        let (is_exact, components) =
            test_exactness_and_components(graph.num_nodes, &graph.edges, &active, &c1).unwrap();
        assert!(is_exact);
        assert_eq!(components, 1);
    }

    #[test]
    fn test_honest_divergence_partition_vanishing_h1() {
        // Disconnected 4-node graph: component 1 = {0, 1}, component 2 = {2, 3}
        let mut graph = BroadcastGraph::new(4);
        graph.add_edge(0, 1, 1).unwrap();
        graph.add_edge(2, 3, 1).unwrap();

        // Node potentials differ across components (honest divergence / fork)
        let node_potentials = vec![100, 100, 999, 999];
        let c1 = coboundary0(&node_potentials, &graph.edges).unwrap();
        assert_eq!(c1, vec![0, 0]);

        let active = graph.filtration_active_edges(1);
        let (is_exact, components) =
            test_exactness_and_components(graph.num_nodes, &graph.edges, &active, &c1).unwrap();
        // Honest partition has vanishing H1 ([d] = 0) and component count > 1
        assert!(is_exact, "H1 must vanish on honest partition");
        assert_eq!(components, 2, "H0 component count must be 2");
    }

    #[test]
    fn test_single_edge_equivocation_on_cycle() {
        // Triangle cycle: 0 -> 1, 1 -> 2, 2 -> 0
        let mut graph = BroadcastGraph::new(3);
        let e0 = graph.add_edge(0, 1, 2).unwrap();
        let e1 = graph.add_edge(1, 2, 2).unwrap();
        let e2 = graph.add_edge(2, 0, 2).unwrap();

        // Equivocation on edge 0: reported difference does not sum to zero around cycle
        // d(0->1) = 5, d(1->2) = 0, d(2->0) = 0 -> sum = 5 != 0
        let cochain = vec![5, 0, 0];
        let cycle = DirectedCycle {
            steps: vec![
                DirectedStep { edge_idx: e0, forward: true },
                DirectedStep { edge_idx: e1, forward: true },
                DirectedStep { edge_idx: e2, forward: true },
            ],
        };
        let res = cycle_residual(&cochain, &cycle, &graph.edges).unwrap();
        assert_eq!(res, 5);

        let active = graph.filtration_active_edges(2);
        let (is_exact, _) =
            test_exactness_and_components(graph.num_nodes, &graph.edges, &active, &cochain).unwrap();
        assert!(!is_exact, "Non-zero cycle residual must produce [d] != 0");
    }

    #[test]
    fn test_bridge_equivocation_blindness() {
        // Tree graph (2 nodes, 1 bridge edge)
        let mut graph = BroadcastGraph::new(2);
        let e0 = graph.add_edge(0, 1, 1).unwrap();

        // Equivocation on the bridge edge: d = 42
        let cochain = vec![42];
        let active = graph.filtration_active_edges(1);

        assert!(graph.is_bridge(&active, e0));
        let (is_exact, _) =
            test_exactness_and_components(graph.num_nodes, &graph.edges, &active, &cochain).unwrap();
        // H1 is completely blind on bridges: every cochain is integrable!
        assert!(is_exact, "H1 must be blind to bridge equivocation");

        let (non_bridges, total) = graph.single_edge_equivocation_detection_ratio(&active);
        assert_eq!(non_bridges, 0);
        assert_eq!(total, 1);
    }

    #[test]
    fn test_detection_fraction_stratification() {
        // Ring of 4 nodes: 4 edges, 0 bridges
        let mut ring = BroadcastGraph::new(4);
        ring.add_edge(0, 1, 1).unwrap();
        ring.add_edge(1, 2, 1).unwrap();
        ring.add_edge(2, 3, 1).unwrap();
        ring.add_edge(3, 0, 1).unwrap();

        let ring_active = ring.filtration_active_edges(1);
        let (ring_nb, ring_tot) = ring.single_edge_equivocation_detection_ratio(&ring_active);
        assert_eq!((ring_nb, ring_tot), (4, 4), "Ring detection fraction must be 1.0");

        // Dumbbell graph: two triangles connected by a bridge
        // Triangle 1: (0, 1), (1, 2), (2, 0)
        // Bridge: (2, 3)
        // Triangle 2: (3, 4), (4, 5), (5, 3)
        let mut dumbbell = BroadcastGraph::new(6);
        dumbbell.add_edge(0, 1, 1).unwrap();
        dumbbell.add_edge(1, 2, 1).unwrap();
        dumbbell.add_edge(2, 0, 1).unwrap();
        let bridge_idx = dumbbell.add_edge(2, 3, 1).unwrap();
        dumbbell.add_edge(3, 4, 1).unwrap();
        dumbbell.add_edge(4, 5, 1).unwrap();
        dumbbell.add_edge(5, 3, 1).unwrap();

        let db_active = dumbbell.filtration_active_edges(1);
        assert!(dumbbell.is_bridge(&db_active, bridge_idx));
        let (db_nb, db_tot) = dumbbell.single_edge_equivocation_detection_ratio(&db_active);
        assert_eq!((db_nb, db_tot), (6, 7), "Dumbbell detection fraction must be 6/7");
    }

    #[test]
    fn test_persistent_filtration_and_delay_birth() {
        // Triangle with varying edge delays: e0(delay 2), e1(delay 5), e2(delay 10)
        let mut graph = BroadcastGraph::new(3);
        graph.add_edge(0, 1, 2).unwrap();
        graph.add_edge(1, 2, 5).unwrap();
        graph.add_edge(2, 0, 10).unwrap();

        // Inconsistent cycle cochain: 1 + 2 + 3 = 6 != 0
        let cochain = vec![1, 2, 3];
        let thresholds = vec![1, 2, 5, 9, 10, 15];

        let result = analyze_persistent_obstruction(&graph, &cochain, &thresholds).unwrap();
        // At tau = 1: 0 edges -> integrable
        // At tau = 2: 1 edge (bridge) -> integrable
        // At tau = 5: 2 edges (tree path) -> integrable
        // At tau = 9: 2 edges -> integrable
        // At tau = 10: 3 edges (cycle completes) -> obstructed!
        // At tau = 15: 3 edges -> obstructed!
        assert_eq!(result.birth_scale, Some(10));
        assert_eq!(result.persistence_length, 5); // 15 - 10
        assert_eq!(
            result.indicator_o_tau,
            vec![
                (1, false),
                (2, false),
                (5, false),
                (9, false),
                (10, true),
                (15, true),
            ]
        );
    }
}
