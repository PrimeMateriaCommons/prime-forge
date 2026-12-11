pub const SCALE: i64 = 1_000_000;
pub const B: i64 = 50;
pub const LAMBDA_GUARD: i64 = 2_000_000; // 2.0 * SCALE

pub fn distance_to_boundary(x_k: i64) -> i64 {
    let r_k = x_k % SCALE;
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
        // se_k = 3160 => guard_band = 6320 < 10000
        let se_k = 3160i64;
        let guard = (LAMBDA_GUARD * se_k) / SCALE;
        assert!(guard < 10000);
    }
}
