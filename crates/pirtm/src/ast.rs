use num_rational::BigRational;
use serde::{Deserialize, Serialize};

/// Fixpoint binder kind: least fixpoint (μ) or greatest fixpoint (ν).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum FixpointKind {
    Mu,
    Nu,
}

/// Binary operation kinds supported in the core algebraic tier.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BinOpKind {
    Add,
    Mul,
}

/// Signed exponent for prime generator words.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum SignedExp {
    Pos(u32),
    Neg(u32),
}

/// A prime generator element in the free-group operator word.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct PrimeGen {
    pub id_tag: u64,
    pub prime: u64,
    pub exp: SignedExp,
}

/// Lipschitz contractivity witness associated with an Unroll node.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct LipschitzWitness {
    pub constant: BigRational,
    pub proof_tag: String,
}

/// Generic proof witness attached to tensor nodes.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct Witness {
    pub tag: String,
    pub payload: String,
}

/// The core PIRTM expression AST (revised from B1-B8, C4-C6).
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(tag = "tag", content = "data")]
pub enum PirtmExpr {
    /// Free variable with assigned prime index.
    FreeVar {
        name: String,
        prime: u64,
    },
    /// Bound variable using de Bruijn index notation (0 = innermost binder).
    BoundVar {
        index: u32,
    },
    /// Exact rational numeric literal.
    Num(BigRational),
    /// Rational scalar multiplication: `c * e`.
    Scale {
        coefficient: BigRational,
        expr: Box<PirtmExpr>,
    },
    /// Binary arithmetic operation (+, *).
    BinaryOp {
        op: BinOpKind,
        left: Box<PirtmExpr>,
        right: Box<PirtmExpr>,
    },
    /// Prime-indexed free group operator word.
    OperatorWord {
        gens: Vec<PrimeGen>,
    },
    /// Contractive fixpoint unroll node.
    Unroll {
        kind: FixpointKind,
        steps: u64,
        seed: BigRational,
        lip: BigRational,
        body: Box<PirtmExpr>,
        #[serde(skip_serializing_if = "Option::is_none")]
        witness: Option<LipschitzWitness>,
    },
    /// Single prime-indexed tensor node (Fix C5).
    TensorNode {
        operator: String,
        prime: u64,
        subs: Vec<PirtmExpr>,
        sups: Vec<PirtmExpr>,
        body: Box<PirtmExpr>,
        #[serde(skip_serializing_if = "Option::is_none")]
        witness: Option<Witness>,
    },
}

impl PirtmExpr {
    pub fn free_var(name: impl Into<String>, prime: u64) -> Self {
        Self::FreeVar {
            name: name.into(),
            prime,
        }
    }

    pub fn bound_var(index: u32) -> Self {
        Self::BoundVar { index }
    }

    pub fn num(q: BigRational) -> Self {
        Self::Num(q)
    }

    pub fn num_from_i64(num: i64, den: i64) -> Self {
        Self::Num(BigRational::new(num.into(), den.into()))
    }

    pub fn scale(coefficient: BigRational, expr: PirtmExpr) -> Self {
        Self::Scale {
            coefficient,
            expr: Box::new(expr),
        }
    }

    pub fn add(left: PirtmExpr, right: PirtmExpr) -> Self {
        Self::BinaryOp {
            op: BinOpKind::Add,
            left: Box::new(left),
            right: Box::new(right),
        }
    }

    pub fn mul(left: PirtmExpr, right: PirtmExpr) -> Self {
        Self::BinaryOp {
            op: BinOpKind::Mul,
            left: Box::new(left),
            right: Box::new(right),
        }
    }

    pub fn unroll(
        kind: FixpointKind,
        steps: u64,
        seed: BigRational,
        lip: BigRational,
        body: PirtmExpr,
        witness: Option<LipschitzWitness>,
    ) -> Self {
        Self::Unroll {
            kind,
            steps,
            seed,
            lip,
            body: Box::new(body),
            witness,
        }
    }

    pub fn tensor_node(
        operator: impl Into<String>,
        prime: u64,
        subs: Vec<PirtmExpr>,
        sups: Vec<PirtmExpr>,
        body: PirtmExpr,
        witness: Option<Witness>,
    ) -> Self {
        Self::TensorNode {
            operator: operator.into(),
            prime,
            subs,
            sups,
            body: Box::new(body),
            witness,
        }
    }

    /// Recursively collects all free variable names occurring in the expression.
    pub fn collect_free_variables(&self) -> Vec<String> {
        let mut vars = Vec::new();
        self.collect_vars_rec(&mut vars);
        vars
    }

    fn collect_vars_rec(&self, out: &mut Vec<String>) {
        match self {
            PirtmExpr::FreeVar { name, .. } => {
                if !out.contains(name) {
                    out.push(name.clone());
                }
            }
            PirtmExpr::BoundVar { .. } | PirtmExpr::Num(_) | PirtmExpr::OperatorWord { .. } => {}
            PirtmExpr::Scale { expr, .. } => expr.collect_vars_rec(out),
            PirtmExpr::BinaryOp { left, right, .. } => {
                left.collect_vars_rec(out);
                right.collect_vars_rec(out);
            }
            PirtmExpr::Unroll { body, .. } => body.collect_vars_rec(out),
            PirtmExpr::TensorNode { subs, sups, body, .. } => {
                for s in subs {
                    s.collect_vars_rec(out);
                }
                for s in sups {
                    s.collect_vars_rec(out);
                }
                body.collect_vars_rec(out);
            }
        }
    }
}
