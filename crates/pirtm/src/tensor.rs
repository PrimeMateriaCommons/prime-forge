use crate::ast::{PirtmExpr, Witness};
use crate::registry::PrimeRegistry;

/// Prime-indexed tensor builder and validator.
#[derive(Debug, Clone)]
pub struct TensorBuilder {
    operator: String,
    prime: u64,
    subs: Vec<PirtmExpr>,
    sups: Vec<PirtmExpr>,
    witness: Option<Witness>,
}

impl TensorBuilder {
    pub fn new(operator: impl Into<String>, registry: &mut PrimeRegistry) -> Self {
        let op_name = operator.into();
        let prime = registry.resolve(&op_name);
        Self {
            operator: op_name,
            prime,
            subs: Vec::new(),
            sups: Vec::new(),
            witness: None,
        }
    }

    pub fn with_prime(operator: impl Into<String>, prime: u64) -> Self {
        Self {
            operator: operator.into(),
            prime,
            subs: Vec::new(),
            sups: Vec::new(),
            witness: None,
        }
    }

    pub fn add_subscript(mut self, expr: PirtmExpr) -> Self {
        self.subs.push(expr);
        self
    }

    pub fn add_superscript(mut self, expr: PirtmExpr) -> Self {
        self.sups.push(expr);
        self
    }

    pub fn with_witness(mut self, witness: Witness) -> Self {
        self.witness = Some(witness);
        self
    }

    pub fn build(self, body: PirtmExpr) -> PirtmExpr {
        PirtmExpr::tensor_node(self.operator, self.prime, self.subs, self.sups, body, self.witness)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use num_rational::BigRational;

    #[test]
    fn test_tensor_builder() {
        let mut reg = PrimeRegistry::new();
        let tensor = TensorBuilder::new("T", &mut reg)
            .add_subscript(PirtmExpr::Num(BigRational::from_integer(2.into())))
            .build(PirtmExpr::FreeVar {
                name: "x".into(),
                prime: reg.resolve("x"),
            });

        match tensor {
            PirtmExpr::TensorNode { operator, subs, .. } => {
                assert_eq!(operator, "T");
                assert_eq!(subs.len(), 1);
            }
            _ => panic!("Expected TensorNode"),
        }
    }
}
