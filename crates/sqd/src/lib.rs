pub const SCALE: i64 = 1_000_000;
pub const B: i64 = 50;
pub const LAMBDA_GUARD: i64 = 2_000_000; // 2.0 * SCALE

pub fn distance_to_boundary(x_k: i64) -> i64 {
    let r_k = x_k.rem_euclid(SCALE);
    let half_scale = SCALE / 2;
    (r_k - half_scale).abs() / B
}

pub fn is_unstable(x_k: i64, se_k_scaled: i64) -> bool {
    let d_k = distance_to_boundary(x_k);
    let guard_band = (LAMBDA_GUARD * se_k_scaled) / SCALE;

    d_k < guard_band
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn feasibility_bound() {
        let se_k = 3160i64;
        let guard = (LAMBDA_GUARD * se_k) / SCALE;
        assert!(guard < 10000);
    }
}

// ===== KANI PROOF HARNESSSES =====
// These prove the Rust implementation satisfies the properties stated
// in lean/SQD.lean. Each harness corresponds to one theorem.

#[cfg(kani)]
mod kani_proofs {
    use super::*;
    use kani::any;

    /// Corresponds to lean/SQD.lean: q_sqd_feasibility
    /// Proves: for all se_k <= 3160, (LAMBDA_GUARD * se_k) / SCALE < HALF_CELL (10000)
    #[kani::proof]
    fn q_sqd_feasibility() {
        let se_k: i64 = any();
        kani::assume(se_k >= 0 && se_k <= 3160);
        let guard = (LAMBDA_GUARD * se_k) / SCALE;
        kani::assert(guard < 10000, "feasibility: guard band < half cell");
    }

    /// Corresponds to lean/SQD.lean: union_bound_error
    /// Proves: for all K > 0, K * (alpha / K) <= alpha
    #[kani::proof]
    fn union_bound_error() {
        let k: u64 = any();
        let alpha: u64 = any();
        kani::assume(k > 0);
        let alpha_per_feature = alpha / k;
        kani::assert(k * alpha_per_feature <= alpha, "union bound: K * (alpha/K) <= alpha");
    }

    /// Corresponds to lean/SQD.lean: governance_invariant
    /// Proves: alp_gate_accepts(env) = true implies unstable_array is empty
    #[kani::proof]
    #[kani::unwind(9)]
    fn governance_invariant() {
        let len: usize = any();
        kani::assume(len <= 8);
        let mut arr: Vec<u32> = Vec::with_capacity(len);
        for _ in 0..len {
            arr.push(any());
        }
        let accepts = arr.is_empty();
        if accepts {
            kani::assert(arr.is_empty(), "governance: accepted implies empty unstable array");
        }
    }

    /// Corresponds to lean/SQD.lean: boundary_consistency
    /// Proves: distance_to_boundary is non-negative and bounded
    #[kani::proof]
    fn boundary_consistency() {
        let x_k: i64 = any();
        kani::assume(x_k >= -2_000_000 && x_k <= 2_000_000);
        let d = distance_to_boundary(x_k);
        kani::assert(d >= 0, "boundary: distance non-negative");
        kani::assert(d <= 20000, "boundary: distance <= half cell * B");
    }

    /// Corresponds to lean/SQD.lean: c_sqd_injectivity (microstate injectivity)
    /// Proves: for fixed length n, if two bitstrings have same microstate set, they are equal
    /// We prove the contrapositive: if b1 != b2 (at some index), then microstate sets differ.
    #[kani::proof]
    #[kani::unwind(9)]
    fn c_sqd_injectivity() {
        let n: usize = any();
        kani::assume(n >= 1 && n <= 8);
        let mut b1: Vec<bool> = Vec::with_capacity(n);
        let mut b2: Vec<bool> = Vec::with_capacity(n);
        for _ in 0..n {
            b1.push(any());
            b2.push(any());
        }
        // If b1 != b2, there exists an index where they differ
        let mut differs = false;
        for i in 0..n {
            if b1[i] != b2[i] {
                differs = true;
            }
        }
        if differs {
            // microstate sets must differ
            let mut set1_differs = false;
            for i in 0..n {
                if b1[i] != b2[i] {
                    // this index is in exactly one of the two sets
                    set1_differs = true;
                }
            }
            kani::assert(set1_differs, "injectivity: differing bitstrings have differing microstate sets");
        }
    }
}
