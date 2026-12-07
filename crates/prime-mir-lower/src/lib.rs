//! MIR text → PIRTM MLIR lowering (ADR-0003 Phase 3a).
//!
//! The mapping table is fixed by ADR-0059. The lowering is **total on the
//! accepted subset and refuses everything else**: a construct it cannot
//! establish is a [`LoweringError::Refused`] naming the MIR construct, never a
//! silent approximation.
//!
//! Why refusal is the safe default: lowering an unannotated call as identity
//! would understate the L1 norm, which could turn an expansive operator into an
//! accepted one — a false negative in the safety direction.

pub mod composition;
pub mod section;

use num_rational::BigRational;
use num_traits::Signed;
use pirtm::ast::{BinOpKind, PirtmExpr};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
/// A construct the lowering refuses, with the reason.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Refusal {
    pub construct: String,
    pub reason: String,
}

/// Why a lowering failed.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum LoweringError {
    /// The MIR construct is outside the accepted subset (ADR-0059).
    Refused(Refusal),
    /// The MIR text could not be parsed.
    Parse(String),
}

impl std::fmt::Display for LoweringError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            LoweringError::Refused(r) => {
                write!(f, "refused MIR construct `{}`: {}", r.construct, r.reason)
            }
            LoweringError::Parse(m) => write!(f, "MIR parse error: {m}"),
        }
    }
}

/// One lowered MIR statement.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum LoweredStmt {
    /// `pirtm.num` — an exact rational constant.
    Num(BigRational),
    /// `pirtm.mul` / `pirtm.add` — scalar arithmetic.
    BinOp { op: BinOpKind, left: Box<PirtmExpr>, right: Box<PirtmExpr> },
    /// `pirtm.tensor_node` — an indexed tensor element.
    TensorNode { operator: String, index: usize },
    /// `pirtm.compose` — composition of two annotated operators.
    Compose { first: String, second: String },
    /// `pirtm.unroll` — a fixed-trip-count loop.
    Unroll { steps: u64 },
}

/// The result of lowering one function body.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LoweredFunction {
    pub name: String,
    pub operator: String,
    pub stmts: Vec<LoweredStmt>,
}

/// A minimal MIR statement model: the subset the lowering understands.
///
/// Anything outside this enum is refused by construction — the parser never
/// produces a variant the table does not cover.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MirStmt {
    Assign { place: String, op: MirOp },
    Drop,
    StorageLive,
    StorageDead,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MirOp {
    Const(BigRational),
    BinOp { op: BinOpKind, left: String, right: String },
    Index { base: String, index: usize },
    Call { callee: String },
    Loop { trip_count: Option<u64> },
}

/// Lower one parsed MIR statement.
///
/// `annotated` is the set of functions carrying `#[pirtm::contractive]`; a
/// `Call` to a callee outside it is refused (ADR-0059).
pub fn lower_stmt(stmt: &MirStmt, annotated: &BTreeMap<String, String>) -> Result<Option<LoweredStmt>, LoweringError> {
    match stmt {
        MirStmt::Drop | MirStmt::StorageLive | MirStmt::StorageDead => Ok(None),
        MirStmt::Assign { op, .. } => match op {
            MirOp::Const(q) => Ok(Some(LoweredStmt::Num(q.clone()))),
            MirOp::BinOp { op, left, right } => Ok(Some(LoweredStmt::BinOp {
                op: *op,
                left: Box::new(PirtmExpr::free_var(left.clone(), 0)),
                right: Box::new(PirtmExpr::free_var(right.clone(), 0)),
            })),
            MirOp::Index { base, index } => Ok(Some(LoweredStmt::TensorNode {
                operator: base.clone(),
                index: *index,
            })),
            MirOp::Call { callee } => match annotated.get(callee) {
                Some(second) => Ok(Some(LoweredStmt::Compose {
                    first: callee.clone(),
                    second: second.clone(),
                })),
                None => Err(LoweringError::Refused(Refusal {
                    construct: format!("Call to `{callee}`"),
                    reason: "callee is not annotated #[pirtm::contractive]; \
                             lowering it as identity would understate the norm"
                        .into(),
                })),
            },
            MirOp::Loop { trip_count } => match trip_count {
                Some(steps) => Ok(Some(LoweredStmt::Unroll { steps: *steps })),
                None => Err(LoweringError::Refused(Refusal {
                    construct: "Loop with data-dependent bound".into(),
                    reason: "the trip count is not a MIR constant, so the unroll \
                             is not total"
                        .into(),
                })),
            },
        },
    }
}

/// Lower a whole function body.
pub fn lower_function(
    name: &str,
    operator: &str,
    body: &[MirStmt],
    annotated: &BTreeMap<String, String>,
) -> Result<LoweredFunction, LoweringError> {
    let mut stmts = Vec::new();
    for stmt in body {
        if let Some(s) = lower_stmt(stmt, annotated)? {
            stmts.push(s);
        }
    }
    Ok(LoweredFunction { name: name.into(), operator: operator.into(), stmts })
}

/// Whether an L1 norm is contractive. Exact rational, strict `<`.
pub fn contractive(norm_1: &BigRational) -> bool {
    *norm_1 < BigRational::from_integer(1.into())
}

/// Absolute value helper used by norm computations over lowered forms.
pub fn abs(q: &BigRational) -> BigRational {
    q.clone().abs()
}

#[cfg(test)]
mod tests {
    use super::*;
    use num_rational::BigRational;
    use std::collections::BTreeMap;

    fn annotated() -> BTreeMap<String, String> {
        let mut m = BTreeMap::new();
        m.insert("g1".into(), "G1".into());
        m
    }

    #[test]
    fn const_lowers_to_num() {
        let s = MirStmt::Assign { place: "x".into(), op: MirOp::Const(BigRational::new(1.into(), 2.into())) };
        assert_eq!(
            lower_stmt(&s, &annotated()).unwrap(),
            Some(LoweredStmt::Num(BigRational::new(1.into(), 2.into())))
        );
    }

    #[test]
    fn binop_lowers_with_operands() {
        let s = MirStmt::Assign {
            place: "y".into(),
            op: MirOp::BinOp { op: BinOpKind::Add, left: "a".into(), right: "b".into() },
        };
        match lower_stmt(&s, &annotated()).unwrap() {
            Some(LoweredStmt::BinOp { op, .. }) => assert_eq!(op, BinOpKind::Add),
            other => panic!("unexpected {other:?}"),
        }
    }

    #[test]
    fn index_lowers_to_tensor_node() {
        let s = MirStmt::Assign {
            place: "t".into(),
            op: MirOp::Index { base: "spec".into(), index: 3 },
        };
        assert_eq!(
            lower_stmt(&s, &annotated()).unwrap(),
            Some(LoweredStmt::TensorNode { operator: "spec".into(), index: 3 })
        );
    }

    // ADR-0059: a call to an unannotated function is refused, not approximated.
    #[test]
    fn unannotated_call_is_refused() {
        let s = MirStmt::Assign {
            place: "z".into(),
            op: MirOp::Call { callee: "unknown".into() },
        };
        match lower_stmt(&s, &annotated()) {
            Err(LoweringError::Refused(r)) => {
                assert_eq!(r.construct, "Call to `unknown`");
                assert!(r.reason.contains("understate"));
            }
            other => panic!("expected refusal, got {other:?}"),
        }
    }

    #[test]
    fn annotated_call_composes() {
        let s = MirStmt::Assign {
            place: "z".into(),
            op: MirOp::Call { callee: "g1".into() },
        };
        assert_eq!(
            lower_stmt(&s, &annotated()).unwrap(),
            Some(LoweredStmt::Compose { first: "g1".into(), second: "G1".into() })
        );
    }

    // A data-dependent loop cannot be unrolled, so it is refused.
    #[test]
    fn unbounded_loop_is_refused() {
        let s = MirStmt::Assign {
            place: "r".into(),
            op: MirOp::Loop { trip_count: None },
        };
        assert!(matches!(
            lower_stmt(&s, &annotated()),
            Err(LoweringError::Refused(_))
        ));
    }

    #[test]
    fn bounded_loop_unrolls() {
        let s = MirStmt::Assign {
            place: "r".into(),
            op: MirOp::Loop { trip_count: Some(4) },
        };
        assert_eq!(
            lower_stmt(&s, &annotated()).unwrap(),
            Some(LoweredStmt::Unroll { steps: 4 })
        );
    }

    #[test]
    fn lifetime_stmts_are_dropped() {
        assert_eq!(lower_stmt(&MirStmt::Drop, &annotated()).unwrap(), None);
        assert_eq!(lower_stmt(&MirStmt::StorageLive, &annotated()).unwrap(), None);
        assert_eq!(lower_stmt(&MirStmt::StorageDead, &annotated()).unwrap(), None);
    }

    #[test]
    fn contractivity_is_strict() {
        assert!(contractive(&BigRational::new(1.into(), 2.into())));
        assert!(!contractive(&BigRational::from_integer(1.into())));
        assert!(!contractive(&BigRational::from_integer(2.into())));
    }

    #[test]
    fn function_lowering_collects_only_mapped_stmts() {
        let body = vec![
            MirStmt::StorageLive,
            MirStmt::Assign { place: "x".into(), op: MirOp::Const(BigRational::from_integer(1.into())) },
            MirStmt::Drop,
        ];
        let f = lower_function("f", "G", &body, &annotated()).unwrap();
        assert_eq!(f.stmts.len(), 1);
        assert_eq!(f.operator, "G");
    }
}