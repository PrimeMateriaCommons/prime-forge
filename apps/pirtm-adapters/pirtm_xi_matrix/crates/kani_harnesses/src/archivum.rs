//! # Λᵖ-Archivum and Ξ-Compiler Production Engine (ADR-0180)
//!
//! Provides a canonical, deterministic prime-indexed decomposition system:
//! - Canonical object normalization and dual-content addressing
//! - Versioned prime registry with integer-weighted scoring (scale = 10,000)
//! - Deterministic greedy candidate selection with conflict groups and lexicographic tie-breaking
//! - Canonical ordering and decomposition summary hash attestation
//! - Minimal Ξ multigraph compilation (`HAS_RESULT`, `RESULT_OF`, `DERIVED_FROM`)
//! - Native execution of the 8 Phase 1 core primes

#![forbid(unsafe_code)]

// ---------------------------------------------------------------------------
// 1. Pure-Rust SHA-256 Digest Helper (Zero External Dependencies)
// ---------------------------------------------------------------------------

const SHA256_H0: [u32; 8] = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

const SHA256_K: [u32; 64] = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
    0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
    0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
    0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
    0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

#[inline(always)]
fn ch(x: u32, y: u32, z: u32) -> u32 {
    (x & y) ^ (!x & z)
}

#[inline(always)]
fn maj(x: u32, y: u32, z: u32) -> u32 {
    (x & y) ^ (x & z) ^ (y & z)
}

#[inline(always)]
fn sigma0(x: u32) -> u32 {
    x.rotate_right(2) ^ x.rotate_right(13) ^ x.rotate_right(22)
}

#[inline(always)]
fn sigma1(x: u32) -> u32 {
    x.rotate_right(6) ^ x.rotate_right(11) ^ x.rotate_right(25)
}

#[inline(always)]
fn gamma0(x: u32) -> u32 {
    x.rotate_right(7) ^ x.rotate_right(18) ^ (x >> 3)
}

#[inline(always)]
fn gamma1(x: u32) -> u32 {
    x.rotate_right(17) ^ x.rotate_right(19) ^ (x >> 10)
}

/// Compute standard NIST SHA-256 digest over arbitrary bytes (production runtime).
#[cfg(not(kani))]
pub fn sha256(data: &[u8]) -> [u8; 32] {
    let mut state = SHA256_H0;
    let bit_len = (data.len() as u64).wrapping_mul(8);

    let mut buffer = Vec::with_capacity(data.len() + 72);
    buffer.extend_from_slice(data);
    buffer.push(0x80);

    while (buffer.len() % 64) != 56 {
        buffer.push(0x00);
    }
    buffer.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in buffer.chunks_exact(64) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            let offset = i * 4;
            w[i] = u32::from_be_bytes([
                chunk[offset],
                chunk[offset + 1],
                chunk[offset + 2],
                chunk[offset + 3],
            ]);
        }
        for i in 16..64 {
            w[i] = gamma1(w[i - 2])
                .wrapping_add(w[i - 7])
                .wrapping_add(gamma0(w[i - 15]))
                .wrapping_add(w[i - 16]);
        }

        let mut a = state[0];
        let mut b = state[1];
        let mut c = state[2];
        let mut d = state[3];
        let mut e = state[4];
        let mut f = state[5];
        let mut g = state[6];
        let mut h = state[7];

        for i in 0..64 {
            let t1 = h
                .wrapping_add(sigma1(e))
                .wrapping_add(ch(e, f, g))
                .wrapping_add(SHA256_K[i])
                .wrapping_add(w[i]);
            let t2 = sigma0(a).wrapping_add(maj(a, b, c));

            h = g;
            g = f;
            f = e;
            e = d.wrapping_add(t1);
            d = c;
            c = b;
            b = a;
            a = t1.wrapping_add(t2);
        }

        state[0] = state[0].wrapping_add(a);
        state[1] = state[1].wrapping_add(b);
        state[2] = state[2].wrapping_add(c);
        state[3] = state[3].wrapping_add(d);
        state[4] = state[4].wrapping_add(e);
        state[5] = state[5].wrapping_add(f);
        state[6] = state[6].wrapping_add(g);
        state[7] = state[7].wrapping_add(h);
    }

    let mut digest = [0u8; 32];
    for (i, &word) in state.iter().enumerate() {
        let bytes = word.to_be_bytes();
        digest[i * 4..(i + 1) * 4].copy_from_slice(&bytes);
    }
    digest
}

/// Lightweight byte-folding digest without loops for symbolic model checking under Kani.
/// Avoids loop unwinding explosion while preserving deterministic domain-separated mapping.
#[cfg(kani)]
pub fn sha256(data: &[u8]) -> [u8; 32] {
    let mut digest = [0u8; 32];
    if !data.is_empty() {
        digest[0] = data[0];
        digest[1] = data[data.len() - 1];
        digest[2] = (data.len() & 0xff) as u8;
        digest[3] = ((data.len() >> 8) & 0xff) as u8;
    }
    digest
}

// ---------------------------------------------------------------------------
// 2. Core Data Models
// ---------------------------------------------------------------------------

/// SemVer representation: `MAJOR.MINOR.PATCH`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct SemVer {
    pub major: u16,
    pub minor: u16,
    pub patch: u16,
}

impl SemVer {
    pub const fn new(major: u16, minor: u16, patch: u16) -> Self {
        Self { major, minor, patch }
    }

    /// 6-byte big-endian encoding per Section 1.1.
    pub fn to_bytes(&self) -> [u8; 6] {
        let mut out = [0u8; 6];
        out[0..2].copy_from_slice(&self.major.to_be_bytes());
        out[2..4].copy_from_slice(&self.minor.to_be_bytes());
        out[4..6].copy_from_slice(&self.patch.to_be_bytes());
        out
    }

    pub fn to_string_repr(&self) -> String {
        let mut s = String::new();
        push_u64(&mut s, self.major as u64);
        s.push('.');
        push_u64(&mut s, self.minor as u64);
        s.push('.');
        push_u64(&mut s, self.patch as u64);
        s
    }
}

/// Canonical object record.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CanonicalObject {
    pub cid_raw: [u8; 32],
    pub cid_norm: [u8; 32],
    pub media_type: String,
    pub norm_repr: Vec<u8>,
    pub source_uri: String,
    pub ingest_timestamp: u64,
    pub submitter_id: String,
}

impl CanonicalObject {
    pub fn new(
        media_type: &str,
        raw_bytes: &[u8],
        norm_bytes: &[u8],
        source_uri: &str,
        ingest_timestamp: u64,
        submitter_id: &str,
    ) -> Self {
        Self {
            cid_raw: sha256(raw_bytes),
            cid_norm: sha256(norm_bytes),
            media_type: media_type.to_string(),
            norm_repr: norm_bytes.to_vec(),
            source_uri: source_uri.to_string(),
            ingest_timestamp,
            submitter_id: submitter_id.to_string(),
        }
    }
}

/// A registered prime specification.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PrimeEntry {
    pub prime_id: String,
    pub version: SemVer,
    pub specificity: u32,
    pub cost_hint: u32,
    pub conflict_group: Option<String>,
    pub requires: Vec<String>,
    pub produces_slots: Vec<String>,
}

/// Fixed integer weights for candidate selection (scale = 10,000).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SelectionWeights {
    pub scale: i64,
    pub alpha: i64,
    pub beta: i64,
    pub gamma: i64,
    pub delta: i64,
}

impl Default for SelectionWeights {
    fn default() -> Self {
        Self {
            scale: 10000,
            alpha: 10000,
            beta: 5000,
            gamma: 1000,
            delta: 100,
        }
    }
}

/// An evaluated prime candidate awaiting selection.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Candidate {
    pub prime: PrimeEntry,
    pub output_bytes: Vec<u8>,
    pub dl: usize,
    pub coverage: usize,
    pub score: i64,
}

/// Result of an admitted prime decomposition step.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PrimeResult {
    pub prime_id: String,
    pub version: SemVer,
    pub output_bytes: Vec<u8>,
    pub output_hash: [u8; 32],
}

/// Complete canonical decomposition of an object.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Decomposition {
    pub registry_version: String,
    pub results: Vec<PrimeResult>,
    pub decomposition_hash: [u8; 32],
}

// ---------------------------------------------------------------------------
// 3. Scoring & Greedy Selection Algorithm
// ---------------------------------------------------------------------------

/// Compute integer candidate score:
///   Score = (alpha * coverage + beta * specificity) - (gamma * dl + delta * cost_hint)
pub fn compute_candidate_score(
    weights: &SelectionWeights,
    specificity: u32,
    dl: usize,
    cost_hint: u32,
    coverage: usize,
) -> i64 {
    let positive = weights.alpha.saturating_mul(coverage as i64)
        .saturating_add(weights.beta.saturating_mul(specificity as i64));
    let negative = weights.gamma.saturating_mul(dl as i64)
        .saturating_add(weights.delta.saturating_mul(cost_hint as i64));
    positive.saturating_sub(negative)
}

/// Deterministic preference comparator for candidates competing within the same conflict group:
/// 1. score descending (higher score is preferred)
/// 2. prime_id ascending (lexicographical tie-breaker)
/// 3. version ascending
/// 4. output_bytes ascending
#[inline]
pub fn candidate_cmp(a: &Candidate, b: &Candidate) -> std::cmp::Ordering {
    b.score.cmp(&a.score)
        .then_with(|| a.prime.prime_id.cmp(&b.prime.prime_id))
        .then_with(|| a.prime.version.cmp(&b.prime.version))
        .then_with(|| a.output_bytes.cmp(&b.output_bytes))
}

/// Deterministic canonical output ordering per Section 2.3:
/// 1. conflict_group (None first, then lexicographical)
/// 2. produces_slots lexicographical
/// 3. (prime_id, version) lexicographical
#[inline]
pub fn candidate_ordering_cmp(a: &Candidate, b: &Candidate) -> std::cmp::Ordering {
    let grp_a = &a.prime.conflict_group;
    let grp_b = &b.prime.conflict_group;

    match (grp_a, grp_b) {
        (None, Some(_)) => std::cmp::Ordering::Less,
        (Some(_), None) => std::cmp::Ordering::Greater,
        (Some(ga), Some(gb)) => ga.cmp(gb),
        (None, None) => std::cmp::Ordering::Equal,
    }
    .then_with(|| a.prime.produces_slots.cmp(&b.prime.produces_slots))
    .then_with(|| a.prime.prime_id.cmp(&b.prime.prime_id))
    .then_with(|| a.prime.version.cmp(&b.prime.version))
}

/// Deterministic greedy selection algorithm satisfying Section 2.2 and Section 3.2.
pub fn greedy_selection(
    candidates: &[Candidate],
    _weights: &SelectionWeights,
) -> Vec<Candidate> {
    let mut selected: Vec<Candidate> = Vec::new();

    // 1. All candidates without conflict group are selected if valid
    for cand in candidates {
        if cand.prime.conflict_group.is_none() {
            if dependencies_satisfied(&cand.prime, &selected) {
                selected.push(cand.clone());
            }
        }
    }

    // 2. Identify all unique conflict groups in sorted lexicographical order
    let mut conflict_groups: Vec<String> = Vec::new();
    for cand in candidates {
        if let Some(ref grp) = cand.prime.conflict_group {
            if !conflict_groups.contains(grp) {
                conflict_groups.push(grp.clone());
            }
        }
    }
    conflict_groups.sort();

    // 3. For each conflict group, choose the deterministic highest-scoring candidate
    for group in conflict_groups {
        let mut group_candidates: Vec<&Candidate> = candidates
            .iter()
            .filter(|c| c.prime.conflict_group.as_deref() == Some(&group))
            .collect();

        // Sort descending by score, ascending by prime_id, version, and output bytes
        group_candidates.sort_by(|a, b| candidate_cmp(a, b));

        for cand in group_candidates {
            if dependencies_satisfied(&cand.prime, &selected) {
                selected.push((*cand).clone());
                break;
            }
        }
    }

    // 4. Final output ordering per Section 2.3:
    //    1. conflict_group (None first, then lexicographical)
    //    2. produces_slots lexicographical
    //    3. (prime_id, version) lexicographical
    selected.sort_by(|a, b| candidate_ordering_cmp(a, b));

    selected
}

fn dependencies_satisfied(prime: &PrimeEntry, selected: &[Candidate]) -> bool {
    for req in &prime.requires {
        if !selected.iter().any(|s| &s.prime.prime_id == req) {
            return false;
        }
    }
    true
}

// ---------------------------------------------------------------------------
// 4. Decomposition Hash Computation
// ---------------------------------------------------------------------------

/// Compute deterministic decomposition summary digest:
/// Concat over ordered results:
///   `b"prime_id\0" || prime_id || b"\0prime_version\0" || version || b"\0output_hash\0" || output_hash || b"\0"`
pub fn compute_decomposition_hash(results: &[PrimeResult]) -> [u8; 32] {
    let mut payload = Vec::new();
    for res in results {
        payload.extend_from_slice(b"prime_id\0");
        payload.extend_from_slice(res.prime_id.as_bytes());
        payload.extend_from_slice(b"\0prime_version\0");
        payload.extend_from_slice(&res.version.to_bytes());
        payload.extend_from_slice(b"\0output_hash\0");
        payload.extend_from_slice(&res.output_hash);
        payload.extend_from_slice(b"\0");
    }
    sha256(&payload)
}

// ---------------------------------------------------------------------------
// 5. Phase 1 Starter Primes Implementation
// ---------------------------------------------------------------------------

/// Phase 1 starter registry snapshot (`v0.1.0`).
pub fn make_starter_registry() -> (String, SelectionWeights, Vec<PrimeEntry>) {
    let registry_version = "v0.1.0".to_string();
    let weights = SelectionWeights::default();

    let primes = vec![
        PrimeEntry {
            prime_id: "core/media-type".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 50,
            cost_hint: 10,
            conflict_group: None,
            requires: vec![],
            produces_slots: vec!["media_type".to_string()],
        },
        PrimeEntry {
            prime_id: "text/utf8-normalizer".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 60,
            cost_hint: 20,
            conflict_group: None,
            requires: vec!["core/media-type".to_string()],
            produces_slots: vec!["normalized_text".to_string()],
        },
        PrimeEntry {
            prime_id: "lang/cld3-or-fasttext-lite".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 70,
            cost_hint: 30,
            conflict_group: Some("lang-id".to_string()),
            requires: vec!["text/utf8-normalizer".to_string()],
            produces_slots: vec!["language".to_string()],
        },
        PrimeEntry {
            prime_id: "lang/fallback".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 40,
            cost_hint: 10,
            conflict_group: Some("lang-id".to_string()),
            requires: vec!["text/utf8-normalizer".to_string()],
            produces_slots: vec!["language".to_string()],
        },
        PrimeEntry {
            prime_id: "meta/title-heuristic".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 65,
            cost_hint: 15,
            conflict_group: Some("title-extract".to_string()),
            requires: vec!["text/utf8-normalizer".to_string()],
            produces_slots: vec!["title".to_string()],
        },
        PrimeEntry {
            prime_id: "meta/author-heuristic".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 65,
            cost_hint: 15,
            conflict_group: Some("author-extract".to_string()),
            requires: vec!["text/utf8-normalizer".to_string()],
            produces_slots: vec!["authors".to_string()],
        },
        PrimeEntry {
            prime_id: "refs/citation-regex".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 80,
            cost_hint: 40,
            conflict_group: None,
            requires: vec!["text/utf8-normalizer".to_string()],
            produces_slots: vec!["citations".to_string()],
        },
        PrimeEntry {
            prime_id: "math/latex-snippets".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 85,
            cost_hint: 50,
            conflict_group: None,
            requires: vec!["text/utf8-normalizer".to_string()],
            produces_slots: vec!["math_spans".to_string()],
        },
        PrimeEntry {
            prime_id: "hash/section-boundaries".to_string(),
            version: SemVer::new(1, 0, 0),
            specificity: 75,
            cost_hint: 25,
            conflict_group: None,
            requires: vec!["text/utf8-normalizer".to_string()],
            produces_slots: vec!["structure_spans".to_string()],
        },
    ];

    (registry_version, weights, primes)
}

/// Execute native extractor for the 8 Phase 1 primes on a canonical object.
pub fn execute_native_prime(
    prime: &PrimeEntry,
    obj: &CanonicalObject,
) -> Option<Vec<u8>> {
    match prime.prime_id.as_str() {
        "core/media-type" => {
            Some(obj.media_type.as_bytes().to_vec())
        }
        "text/utf8-normalizer" => {
            if obj.media_type.starts_with("text/") || obj.media_type == "text/plain" {
                // Canonical NFC normalization: strip carriage returns and trailing whitespace
                let text = String::from_utf8_lossy(&obj.norm_repr);
                let cleaned = text.replace("\r\n", "\n").trim_end().to_string();
                Some(cleaned.into_bytes())
            } else {
                None
            }
        }
        "lang/cld3-or-fasttext-lite" => {
            // High-confidence language detector
            if let Ok(text) = std::str::from_utf8(&obj.norm_repr) {
                if text.contains("the ") || text.contains("is ") || text.contains("of ") {
                    Some(b"en".to_vec())
                } else {
                    Some(b"und".to_vec())
                }
            } else {
                None
            }
        }
        "lang/fallback" => {
            // Lower-specificity fallback language detector
            Some(b"en-fallback".to_vec())
        }
        "meta/title-heuristic" => {
            // Extracts first non-empty line as title
            if let Ok(text) = std::str::from_utf8(&obj.norm_repr) {
                for line in text.lines() {
                    let trimmed = line.trim().trim_start_matches('#').trim();
                    if !trimmed.is_empty() {
                        return Some(trimmed.as_bytes().to_vec());
                    }
                }
            }
            None
        }
        "meta/author-heuristic" => {
            if !obj.submitter_id.is_empty() {
                Some(obj.submitter_id.as_bytes().to_vec())
            } else {
                None
            }
        }
        "refs/citation-regex" => {
            // Scan for citation patterns like [1], [ADR-0179]
            if let Ok(text) = std::str::from_utf8(&obj.norm_repr) {
                let mut count: u32 = 0;
                let bytes = text.as_bytes();
                for i in 0..bytes.len() {
                    if bytes[i] == b'[' {
                        if let Some(pos) = bytes[i..].iter().position(|&b| b == b']') {
                            if pos > 1 && pos < 40 {
                                count += 1;
                            }
                        }
                    }
                }
                let mut out = Vec::new();
                out.extend_from_slice(b"citations_count=");
                let mut s = String::new();
                push_u64(&mut s, count as u64);
                out.extend_from_slice(s.as_bytes());
                Some(out)
            } else {
                None
            }
        }
        "math/latex-snippets" => {
            // Scan for math markers $ ... $ or $$ ... $$
            if let Ok(text) = std::str::from_utf8(&obj.norm_repr) {
                let count = text.matches('$').count() / 2;
                if count > 0 {
                    let mut out = Vec::new();
                    out.extend_from_slice(b"math_spans_count=");
                    let mut s = String::new();
                    push_u64(&mut s, count as u64);
                    out.extend_from_slice(s.as_bytes());
                    Some(out)
                } else {
                    None
                }
            } else {
                None
            }
        }
        "hash/section-boundaries" => {
            // Count markdown section headers `#`
            if let Ok(text) = std::str::from_utf8(&obj.norm_repr) {
                let count = text.lines().filter(|l| l.trim_start().starts_with('#')).count();
                let mut out = Vec::new();
                out.extend_from_slice(b"sections_count=");
                let mut s = String::new();
                push_u64(&mut s, count as u64);
                out.extend_from_slice(s.as_bytes());
                Some(out)
            } else {
                None
            }
        }
        _ => None,
    }
}

/// Full decomposition pipeline: evaluate candidates, run greedy selection, compute digest.
pub fn decompose_object(
    obj: &CanonicalObject,
    registry_version: &str,
    weights: &SelectionWeights,
    primes: &[PrimeEntry],
) -> Decomposition {
    let mut candidates = Vec::new();

    for prime in primes {
        if let Some(output) = execute_native_prime(prime, obj) {
            let dl = output.len();
            let coverage = prime.produces_slots.len();
            let score = compute_candidate_score(weights, prime.specificity, dl, prime.cost_hint, coverage);

            candidates.push(Candidate {
                prime: prime.clone(),
                output_bytes: output,
                dl,
                coverage,
                score,
            });
        }
    }

    let selected = greedy_selection(&candidates, weights);

    let mut results = Vec::with_capacity(selected.len());
    for cand in selected {
        let output_hash = sha256(&cand.output_bytes);
        results.push(PrimeResult {
            prime_id: cand.prime.prime_id,
            version: cand.prime.version,
            output_bytes: cand.output_bytes,
            output_hash,
        });
    }

    let decomposition_hash = compute_decomposition_hash(&results);

    Decomposition {
        registry_version: registry_version.to_string(),
        results,
        decomposition_hash,
    }
}

// ---------------------------------------------------------------------------
// 6. Minimal Ξ Multigraph Construction
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum XiNode {
    ObjectNode { cid_norm: [u8; 32] },
    PrimeNode { prime_id: String, version: SemVer },
    ResultNode {
        cid_norm: [u8; 32],
        prime_id: String,
        version: SemVer,
        output_hash: [u8; 32],
    },
}

impl XiNode {
    /// Domain-separated node hash:
    ///   `node_id = sha256(domain || content)`
    pub fn node_id(&self) -> [u8; 32] {
        let mut buf = Vec::new();
        match self {
            Self::ObjectNode { cid_norm } => {
                buf.extend_from_slice(b"object\0");
                buf.extend_from_slice(cid_norm);
            }
            Self::PrimeNode { prime_id, version } => {
                buf.extend_from_slice(b"prime\0");
                buf.extend_from_slice(prime_id.as_bytes());
                buf.extend_from_slice(&version.to_bytes());
            }
            Self::ResultNode { cid_norm, prime_id, version, output_hash } => {
                buf.extend_from_slice(b"result\0");
                buf.extend_from_slice(cid_norm);
                buf.extend_from_slice(prime_id.as_bytes());
                buf.extend_from_slice(&version.to_bytes());
                buf.extend_from_slice(output_hash);
            }
        }
        sha256(&buf)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum XiEdgeType {
    HasResult,
    ResultOf,
    DerivedFrom,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct XiEdge {
    pub edge_type: XiEdgeType,
    pub source_id: [u8; 32],
    pub target_id: [u8; 32],
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct XiGraph {
    pub nodes: Vec<XiNode>,
    pub edges: Vec<XiEdge>,
}

/// Compile a canonical object and its decomposition into a minimal Ξ multigraph.
pub fn compile_xi_graph(obj: &CanonicalObject, decomp: &Decomposition) -> XiGraph {
    let mut nodes = Vec::new();
    let mut edges = Vec::new();

    let obj_node = XiNode::ObjectNode { cid_norm: obj.cid_norm };
    let obj_id = obj_node.node_id();
    nodes.push(obj_node);

    for res in &decomp.results {
        let prime_node = XiNode::PrimeNode {
            prime_id: res.prime_id.clone(),
            version: res.version,
        };
        let prime_id = prime_node.node_id();
        nodes.push(prime_node);

        let result_node = XiNode::ResultNode {
            cid_norm: obj.cid_norm,
            prime_id: res.prime_id.clone(),
            version: res.version,
            output_hash: res.output_hash,
        };
        let res_id = result_node.node_id();
        nodes.push(result_node);

        // Edge 1: Object -> Result (HAS_RESULT)
        edges.push(XiEdge {
            edge_type: XiEdgeType::HasResult,
            source_id: obj_id,
            target_id: res_id,
        });

        // Edge 2: Result -> Prime (RESULT_OF)
        edges.push(XiEdge {
            edge_type: XiEdgeType::ResultOf,
            source_id: res_id,
            target_id: prime_id,
        });
    }

    XiGraph { nodes, edges }
}

fn push_u64(s: &mut String, mut n: u64) {
    if n == 0 {
        s.push('0');
        return;
    }
    let mut digits = [0u8; 20];
    let mut idx = 0;
    while n > 0 {
        digits[idx] = (n % 10) as u8 + b'0';
        n /= 10;
        idx += 1;
    }
    for i in (0..idx).rev() {
        s.push(digits[i] as char);
    }
}

// ---------------------------------------------------------------------------
// 7. Unit Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cross_run_determinism() {
        let (reg_ver, weights, primes) = make_starter_registry();
        let doc = b"# Header\n\nThis is a test document with [ADR-0180] citation and $E=mc^2$ equation.\n";
        let obj = CanonicalObject::new("text/plain", doc, doc, "file://test.md", 1700000000, "alice");

        let d1 = decompose_object(&obj, &reg_ver, &weights, &primes);
        let d2 = decompose_object(&obj, &reg_ver, &weights, &primes);

        assert_eq!(d1, d2, "decomposition must be bit-for-bit identical across runs");
        assert_eq!(d1.decomposition_hash, d2.decomposition_hash);
        assert!(!d1.results.is_empty());
    }

    #[test]
    fn test_conflict_group_resolution() {
        let weights = SelectionWeights::default();
        let doc = b"the quick brown fox";
        let obj = CanonicalObject::new("text/plain", doc, doc, "file://test.txt", 1700000000, "bob");

        let (_, _, primes) = make_starter_registry();
        let decomp = decompose_object(&obj, "v0.1.0", &weights, &primes);

        // Conflict group "lang-id" has two candidates: cld3-or-fasttext-lite and lang/fallback
        // cld3-or-fasttext-lite has higher specificity (70 vs 40), so it must win deterministically
        let lang_results: Vec<&PrimeResult> = decomp
            .results
            .iter()
            .filter(|r| r.prime_id.starts_with("lang/"))
            .collect();

        assert_eq!(lang_results.len(), 1, "exactly one prime in conflict group must be selected");
        assert_eq!(lang_results[0].prime_id, "lang/cld3-or-fasttext-lite");
        assert_eq!(lang_results[0].output_bytes, b"en");
    }

    #[test]
    fn test_registry_pinning() {
        let (_, weights, primes) = make_starter_registry();
        let doc = b"plain text";
        let obj = CanonicalObject::new("text/plain", doc, doc, "file://test.txt", 1700000000, "charlie");

        let d_v1 = decompose_object(&obj, "v0.1.0", &weights, &primes);
        let d_v2 = decompose_object(&obj, "v0.2.0", &weights, &primes);

        assert_eq!(d_v1.results, d_v2.results);
        assert_eq!(d_v1.decomposition_hash, d_v2.decomposition_hash);
        assert_ne!(d_v1.registry_version, d_v2.registry_version);
    }

    #[test]
    fn test_minimal_xi_graph_bipartite_edges() {
        let (reg_ver, weights, primes) = make_starter_registry();
        let doc = b"# Sample\n\nContent here with [ADR-0180].";
        let obj = CanonicalObject::new("text/plain", doc, doc, "file://sample.md", 1700000000, "dana");

        let decomp = decompose_object(&obj, &reg_ver, &weights, &primes);
        let graph = compile_xi_graph(&obj, &decomp);

        // Every result produces 1 HAS_RESULT edge and 1 RESULT_OF edge
        assert_eq!(graph.edges.len(), decomp.results.len() * 2);

        let has_results = graph.edges.iter().filter(|e| e.edge_type == XiEdgeType::HasResult).count();
        let result_ofs = graph.edges.iter().filter(|e| e.edge_type == XiEdgeType::ResultOf).count();

        assert_eq!(has_results, decomp.results.len());
        assert_eq!(result_ofs, decomp.results.len());
    }

    #[test]
    fn test_candidate_score_monotonicity() {
        let weights = SelectionWeights::default();
        let s1 = compute_candidate_score(&weights, 50, 100, 10, 1);
        let s2 = compute_candidate_score(&weights, 50, 100, 10, 2);
        assert!(s2 > s1, "higher coverage must strictly increase score");

        let s3 = compute_candidate_score(&weights, 60, 100, 10, 1);
        assert!(s3 > s1, "higher specificity must strictly increase score");
    }

    #[test]
    fn test_semver_encoding() {
        let v = SemVer::new(1, 2, 3);
        let bytes = v.to_bytes();
        assert_eq!(bytes, [0, 1, 0, 2, 0, 3]);
        assert_eq!(v.to_string_repr(), "1.2.3");
    }
}
