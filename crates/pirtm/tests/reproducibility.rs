use pirtm::ast::PirtmExpr;
use pirtm::crmf::seal_hex;
use pirtm::registry::PrimeRegistry;
use num_rational::BigRational;

/// Build the same PIRTM expression twice with independently created registries
/// and assert byte-identical seals (reproducibility per ADR-0037 criterion 6).
fn build_source() -> String {
    let mut reg = PrimeRegistry::new();
    let p = reg.resolve("x");
    let expr = PirtmExpr::scale(
        BigRational::new(1.into(), 2.into()),
        PirtmExpr::FreeVar {
            name: "x".into(),
            prime: p,
        },
    );
    seal_hex(&expr, &reg)
}

#[test]
fn same_source_produces_byte_identical_seal() {
    let digest1 = build_source();
    let digest2 = build_source();
    assert_eq!(digest1, digest2, "same source must produce byte-identical output");
    assert_eq!(digest1.len(), 64, "SHA-256 hex digest must be 64 chars");
}
