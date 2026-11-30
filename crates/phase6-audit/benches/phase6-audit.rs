//! Criterion benchmarks for the Phase 6 deterministic surfaces.
//! Group and function names are part of the PR gate configuration in
//! `benches/benchmark-config.toml`; do not rename them casually.

use criterion::{Criterion, criterion_group, criterion_main};
use phase6_audit::{Phase6Package, VerifyConfig, verdict_from_digits};
use std::hint::black_box;

const DIGITS: [u32; 22] = [
    2, 2, 2, 2, 2, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0,
];

fn bench_verdict_selector(c: &mut Criterion) {
    let mut group = c.benchmark_group("phase6-selector");
    group.bench_function("verdict_from_digits-22", |b| {
        b.iter(|| verdict_from_digits(black_box(&DIGITS)))
    });
    group.finish();
}

fn bench_judge(c: &mut Criterion) {
    let package = Phase6Package::seal(phase6_audit::tests_support::valid_body());
    let config = VerifyConfig::default();
    let mut group = c.benchmark_group("phase6-judge");
    group.bench_function("evaluate-valid-fixture", |b| {
        b.iter(|| phase6_audit::evaluate(black_box(&package), black_box(&config)))
    });
    group.finish();
}

criterion_group!(phase6_group, bench_verdict_selector, bench_judge);
criterion_main!(phase6_group);
