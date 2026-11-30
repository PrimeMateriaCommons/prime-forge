use serde_json::Value;
use crate::ast::PirtmExpr;
use crate::registry::PrimeRegistry;

/// Converts an expression and prime registry to a canonical, deterministically sorted JSON value.
pub fn canonical_json(expr: &PirtmExpr, registry: &PrimeRegistry) -> serde_json::Result<Value> {
    let expr_val = serde_json::to_value(expr)?;
    let reg_val = serde_json::to_value(registry)?;
    
    let mut map = serde_json::Map::new();
    map.insert("expr".to_string(), expr_val);
    map.insert("prime_registry".to_string(), reg_val);
    
    Ok(Value::Object(map))
}
