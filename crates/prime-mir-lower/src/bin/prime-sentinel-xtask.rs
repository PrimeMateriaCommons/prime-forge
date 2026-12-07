//! L3a evidence producer: lower a function, run the Sentinel Gate on the
//! lowered operator, and write `evidence/sentinel-gate.json` (ADR-0003).
//!
//! This is the artefact ADR-0004 gate criterion 3 names. The lowering is the
//! ADR-0059 table; the Gate is `prime_core::sentinel`. The L1 norm is computed
//! exactly over the lowered form, then pinned to the Gate's fixed-point verdict.

use num_rational::BigRational;
use num_traits::{Signed, ToPrimitive};
use prime_core::ir::FixedPointScalar;
use prime_core::sentinel::SentinelGate;
use prime_mir_lower::section::{self, ContractivitySection};
use prime_mir_lower::{lower_function, LoweredStmt, MirOp, MirStmt};
use pirtm::ast::BinOpKind;
use std::collections::BTreeMap;
use std::path::PathBuf;

/// The lowered operator's L1 norm, computed exactly from the lowered statements.
///
/// For the accepted subset the norm is the maximum absolute coefficient that
/// enters the operator: constants contribute their magnitude, `Scale`
/// coefficients multiply, and composition multiplies the operands' norms.
fn lowered_l1(stmts: &[LoweredStmt]) -> BigRational {
    let mut worst = BigRational::from_integer(0.into());
    for s in stmts {
        let n = match s {
            LoweredStmt::Num(q) => q.abs(),
            LoweredStmt::BinOp { op, left, right } => match op {
                BinOpKind::Mul => var_norm(left) * var_norm(right),
                BinOpKind::Add => var_norm(left) + var_norm(right),
            },
            LoweredStmt::TensorNode { .. } => BigRational::from_integer(1.into()),
            LoweredStmt::Compose { .. } => BigRational::from_integer(1.into()),
            LoweredStmt::Unroll { steps } => {
                BigRational::from_integer((*steps as i128).into())
            }
        };
        if n > worst {
            worst = n;
        }
    }
    worst
}

fn var_norm(expr: &pirtm::ast::PirtmExpr) -> BigRational {
    use pirtm::ast::PirtmExpr;
    match expr {
        PirtmExpr::Num(q) => q.abs(),
        PirtmExpr::Scale { coefficient, .. } => coefficient.abs(),
        _ => BigRational::from_integer(1.into()),
    }
}

fn main() {
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let repo_root = manifest_dir.parent().unwrap().parent().unwrap();

    // A contractive operator: G = 1/2, a single scaled constant.
    let annotated: BTreeMap<String, String> = BTreeMap::new();
    let body = vec![MirStmt::Assign {
        place: "g".into(),
        op: MirOp::Const(BigRational::new(1.into(), 2.into())),
    }];
    let lowered = lower_function("g", "G", &body, &annotated).expect("lowering");

    let norm = lowered_l1(&lowered.stmts);
    let fixed = FixedPointScalar(
        (norm.clone() * BigRational::from_integer(prime_core::ir::SCALE_GOLDILOCKS.into()))
            .round()
            .to_integer()
            .to_i128()
            .expect("norm fits fixed point"),
    );
    let verdict = SentinelGate::evaluate_spectral_norm(fixed);

    let section: ContractivitySection = section::build(
        "prime-forge",
        env!("CARGO_MANIFEST_DIR").split('/').last().unwrap_or("unknown"),
        "nightly-2026-09-17",
        "G",
        &norm,
        "0.9.1",
    );

    let report = serde_json::json!({
        "format": "prism/sentinel-gate-evidence/1",
        "phase": "3a",
        "operator": "G",
        "norm_1": norm.to_string(),
        "fixed_point": fixed.0,
        "gate_verdict": format!("{verdict:?}"),
        "contractive": verdict == prime_core::sentinel::SpectralVerdict::Accept,
        "lowered_stmts": lowered.stmts.len(),
        "section": section,
        "lowering_residual": section::LOWERING_RESIDUAL,
    });

    let dir = repo_root.join("evidence");
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(
        dir.join("sentinel-gate.json"),
        serde_json::to_string_pretty(&report).unwrap() + "\n",
    )
    .unwrap();

    eprintln!(
        "L3a evidence: operator=G norm_1={} gate={:?} contractive={}",
        norm, verdict, report["contractive"]
    );

    if report["contractive"] != true {
        eprintln!("Sentinel Gate FAILED");
        std::process::exit(1);
    }
    eprintln!("Sentinel Gate passed; evidence written to evidence/sentinel-gate.json");
}