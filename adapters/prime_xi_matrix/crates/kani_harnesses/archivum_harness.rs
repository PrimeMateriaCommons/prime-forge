// rust/kani_harnesses/archivum_harness.rs
//! Formal verification harnesses for Archivum and Compiler specifications (ADR-0180).

#[allow(unused_imports)]
use crate::archivum::{
    candidate_cmp, compile_xi_graph, compute_candidate_score, greedy_selection, Candidate,
    CanonicalObject, Decomposition, PrimeEntry, PrimeResult, SelectionWeights, SemVer, XiEdgeType,
};

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(2)]
pub fn verify_candidate_score_monotonicity() {
    let weights = SelectionWeights::default();

    let specificity: u32 = kani::any();
    kani::assume(specificity <= 100);

    let dl: usize = kani::any();
    kani::assume(dl <= 1000);

    let cost_hint: u32 = kani::any();
    kani::assume(cost_hint <= 100);

    let cov: usize = kani::any();
    kani::assume(cov <= 10);

    let score1 = compute_candidate_score(&weights, specificity, dl, cost_hint, cov);
    let score2 = compute_candidate_score(&weights, specificity, dl, cost_hint, cov + 1);

    // Higher coverage must strictly increase score (alpha = 10,000 > 0)
    assert!(score2 > score1);
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(2)]
pub fn verify_candidate_preference_ordering() {
    let score1: i64 = kani::any();
    let score2: i64 = kani::any();
    kani::assume(score1 >= -50000 && score1 <= 50000);
    kani::assume(score2 >= -50000 && score2 <= 50000);

    let c1 = Candidate {
        prime: PrimeEntry {
            prime_id: "a".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 70,
            cost_hint: 20,
            conflict_group: Some("g".to_string()),
            requires: vec![],
            produces_slots: vec!["s".to_string()],
        },
        output_bytes: vec![1],
        dl: 1,
        coverage: 1,
        score: score1,
    };

    let c2 = Candidate {
        prime: PrimeEntry {
            prime_id: "b".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 50,
            cost_hint: 10,
            conflict_group: Some("g".to_string()),
            requires: vec![],
            produces_slots: vec!["s".to_string()],
        },
        output_bytes: vec![2],
        dl: 1,
        coverage: 1,
        score: score2,
    };

    let ord = candidate_cmp(&c1, &c2);
    let rev = candidate_cmp(&c2, &c1);

    // Antisymmetry of preference ordering
    assert_eq!(ord, rev.reverse());

    // Higher score strictly preferred (Ordering::Less means first is better in descending sort)
    if score1 > score2 {
        assert_eq!(ord, std::cmp::Ordering::Less);
    } else if score2 > score1 {
        assert_eq!(ord, std::cmp::Ordering::Greater);
    } else {
        // Equal scores break ties by prime_id ascending: "a" < "b" -> Less
        assert_eq!(ord, std::cmp::Ordering::Less);
    }
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(4)]
pub fn verify_xi_graph_edge_integrity() {
    let dummy_hash = [0u8; 32];
    let obj = CanonicalObject {
        cid_raw: dummy_hash,
        cid_norm: dummy_hash,
        media_type: "text/plain".to_string(),
        norm_repr: vec![],
        source_uri: "uri".to_string(),
        ingest_timestamp: 0,
        submitter_id: "user".to_string(),
    };

    let decomp = Decomposition {
        registry_version: "v0.1.0".to_string(),
        results: vec![PrimeResult {
            prime_id: "core/media-type".to_string(),
            version: SemVer::new(1, 0, 0),
            output_bytes: vec![1, 2],
            output_hash: dummy_hash,
        }],
        decomposition_hash: dummy_hash,
    };

    let graph = compile_xi_graph(&obj, &decomp);

    // Exactly 2 edges per prime result (HAS_RESULT and RESULT_OF)
    assert_eq!(graph.edges.len(), 2);
    assert_eq!(graph.edges[0].edge_type, XiEdgeType::HasResult);
    assert_eq!(graph.edges[1].edge_type, XiEdgeType::ResultOf);

    // No self-loops
    assert_ne!(graph.edges[0].source_id, graph.edges[0].target_id);
    assert_ne!(graph.edges[1].source_id, graph.edges[1].target_id);
}
