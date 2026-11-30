//! Criterion benchmarks for the Phase 7 deterministic surfaces.
//! Group and function names are part of the PR gate configuration in
//! `benches/benchmark-config.toml`; do not rename them casually.

use criterion::{Criterion, criterion_group, criterion_main};
use phase7_federation::{DIGITS, VerifyConfig, evaluate, fixtures, verdict_from_digits};
use std::hint::black_box;

fn selector_digits() -> [u32; DIGITS] {
    let mut digits = [2u32; DIGITS];
    digits[10..=16].fill(1);
    digits[17] = 0;
    digits[18..=25].fill(1);
    digits[26..=29].fill(0);
    digits[30] = 1;
    digits[31] = 1;
    digits[32] = 0;
    digits[33] = 1;
    digits[34] = 1;
    digits
}

fn bench_verdict_selector(c: &mut Criterion) {
    let digits = selector_digits();
    let mut group = c.benchmark_group("phase7-selector");
    group.bench_function("verdict_from_digits-35", |b| {
        b.iter(|| verdict_from_digits(black_box(&digits)))
    });
    group.finish();
}

fn bench_judge(c: &mut Criterion) {
    let package = fixtures::valid_package();
    let config = VerifyConfig::default();
    let mut group = c.benchmark_group("phase7-judge");
    group.bench_function("evaluate-valid-fixture", |b| {
        b.iter(|| evaluate(black_box(&package), black_box(&config)))
    });
    group.finish();
}

criterion_group!(phase7_group, bench_verdict_selector, bench_judge);
criterion_main!(phase7_group);
