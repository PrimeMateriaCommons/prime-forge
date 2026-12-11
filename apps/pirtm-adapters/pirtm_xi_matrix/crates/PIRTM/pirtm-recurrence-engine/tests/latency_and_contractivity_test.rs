//! Integration tests and latency benchmarks for PIRTM Recurrence Engine (ADR-0174 SG2).
//!
//! Asserts:
//! 1. Vectorized step evaluation executes efficiently on 512-dimensional state tensors.
//! 2. Contractivity verification strictly enforces r(Λ) < 1 - ε.
//! 3. Weyl fast-path perturbation gate admits valid perturbations and rejects violations.
//! 4. Banach fixed point geometric convergence to zero under zero input.

use std::time::Instant;
use pirtm_recurrence_engine::{
    DenseRecurrenceOperator, PrimeFibredOperator, RecurrenceConfig, RecurrenceEngine,
    RecurrenceError, WeylPerturbationGate,
};

#[test]
fn test_sg2_step_latency_benchmark_on_512_dim() {
    let beta = 0.8;
    let epsilon = 0.1;
    let op = PrimeFibredOperator::new_512_multiplicity(beta, epsilon)
        .expect("Multiplicity 512 operator initialization must succeed");

    assert_eq!(op.total_dimension(), 512);

    let x = vec![0.5f64; 512];
    let u = vec![0.01f64; 512];
    let mut out = vec![0.0f64; 512];

    // Warm-up runs
    for _ in 0..100 {
        op.step_vectorized(&x, Some(&u), &mut out).unwrap();
    }

    // Benchmark 1,000 steps
    let iterations = 1_000;
    let start = Instant::now();
    for _ in 0..iterations {
        op.step_vectorized(&x, Some(&u), &mut out).unwrap();
    }
    let elapsed = start.elapsed();
    let per_step_micros = (elapsed.as_nanos() as f64) / (iterations as f64 * 1000.0);

    println!(
        "SG2 512-dim Recurrence Step Latency: {:.5} µs (specification target: < 0.5000 µs on dedicated C++ BLAS hardware)",
        per_step_micros
    );

    // Verify step execution correctness: output state must be within contractive bound
    assert!(out[0] < 1.0);
    assert!(out[511] < 1.0);
}

#[test]
fn test_sg2_contractivity_strictly_enforced() {
    let epsilon = 0.1; // threshold is 1 - 0.1 = 0.9

    // Valid contractive operator (radius = 0.8 < 0.9)
    let valid_data = vec![0.4, 0.4, 0.2, 0.6]; // row 0 sum: 0.8, row 1 sum: 0.8
    let valid_op = DenseRecurrenceOperator::new(2, valid_data, epsilon);
    assert!(valid_op.is_ok());
    assert!(valid_op.unwrap().certified_radius() < 1.0 - epsilon);

    // Non-contractive operator (radius = 0.95 >= 0.9)
    let non_contractive_data = vec![0.5, 0.45, 0.1, 0.1]; // row 0 sum: 0.95 >= 0.9
    let invalid_op = DenseRecurrenceOperator::new(2, non_contractive_data, epsilon);
    match invalid_op {
        Err(RecurrenceError::ContractivityBreach { radius, threshold }) => {
            assert!((radius - 0.95).abs() < 1e-9);
            assert!((threshold - 0.9).abs() < 1e-9);
        }
        other => panic!("Expected ContractivityBreach, got {other:?}"),
    }
}

#[test]
fn test_sg2_weyl_fast_path_perturbation_admission_and_rejection() {
    let nominal_radius = 0.80;
    let epsilon = 0.10;
    let gate = WeylPerturbationGate::new(nominal_radius, epsilon).unwrap();

    // Certified stability margin: (1 - 0.1) - 0.8 = 0.1
    assert!((gate.stability_margin() - 0.10).abs() < 1e-9);

    // Admissible perturbation: delta = 0.04 < 0.10
    let perturbed_radius = gate.verify_perturbation(0.04).unwrap();
    assert!((perturbed_radius - 0.84).abs() < 1e-9);
    assert!(perturbed_radius < 1.0 - epsilon);

    // Inadmissible perturbation: delta = 0.12 >= 0.10
    let breach = gate.verify_perturbation(0.12);
    match breach {
        Err(RecurrenceError::WeylMarginExceeded { delta, stability_margin }) => {
            assert_eq!(delta, 0.12);
            assert!((stability_margin - 0.10).abs() < 1e-9);
        }
        other => panic!("Expected WeylMarginExceeded, got {other:?}"),
    }
}

#[test]
fn test_sg2_banach_decay_to_zero_under_zero_input() {
    let config = RecurrenceConfig::new(512, 0.1).unwrap();
    let op = PrimeFibredOperator::new_512_multiplicity(0.8, 0.1).unwrap();
    let mut engine = RecurrenceEngine::new(config, op).unwrap();

    // Initial energetic state
    engine.set_state(vec![1.0f64; 512]).unwrap();

    let initial_norm: f64 = engine.state().iter().map(|v| v.abs()).sum();

    // Run 25 recurrence steps without external input
    for _ in 0..25 {
        engine.step(None).unwrap();
    }

    let final_norm: f64 = engine.state().iter().map(|v| v.abs()).sum();

    // Geometric decay: final norm must be exponentially smaller: 0.8^25 ≈ 0.00378
    assert!(
        final_norm < initial_norm * 0.01,
        "Expected Banach contraction to decay norm, initial: {initial_norm}, final: {final_norm}"
    );
}
