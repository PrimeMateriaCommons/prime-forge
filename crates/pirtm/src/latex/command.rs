/// Classification of LaTeX mathematical commands (Fix B5).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CommandClass {
    /// Large operators accepting limits/scripts (e.g. \sum, \prod, \bigotimes).
    BigOperator,
    /// Commands taking a fixed number of mandatory brace arguments (e.g. \frac{a}{b} with arity 2).
    FixedArity(usize),
    /// Fixpoint binders (e.g. \mu, \nu).
    Fixpoint,
    /// Greek and mathematical symbols.
    Symbol,
    /// Operator letter symbols (e.g. \operatorname{...} or Hecke T).
    Operator,
    /// Unknown or unsupported command.
    Unknown,
}

/// Classifies a LaTeX command name (without leading backslash).
pub fn classify_command(cmd: &str) -> CommandClass {
    match cmd {
        "sum" | "prod" | "bigotimes" | "bigoplus" | "bigcup" | "bigcap" => CommandClass::BigOperator,
        "frac" => CommandClass::FixedArity(2),
        "sqrt" => CommandClass::FixedArity(1),
        "mu" | "nu" => CommandClass::Fixpoint,
        "alpha" | "beta" | "gamma" | "delta" | "epsilon" | "zeta" | "eta" | "theta"
        | "iota" | "kappa" | "lambda" | "xi" | "pi" | "rho" | "sigma" | "tau"
        | "upsilon" | "phi" | "chi" | "psi" | "omega" => CommandClass::Symbol,
        "cdot" | "times" | "circ" | "otimes" | "oplus" => CommandClass::Symbol,
        "T" | "H" | "W" | "L" => CommandClass::Operator,
        _ => CommandClass::Unknown,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_classify_command() {
        assert_eq!(classify_command("frac"), CommandClass::FixedArity(2));
        assert_eq!(classify_command("sum"), CommandClass::BigOperator);
        assert_eq!(classify_command("prod"), CommandClass::BigOperator);
        assert_eq!(classify_command("mu"), CommandClass::Fixpoint);
        assert_eq!(classify_command("nu"), CommandClass::Fixpoint);
        assert_eq!(classify_command("sigma"), CommandClass::Symbol);
        assert_eq!(classify_command("T"), CommandClass::Operator);
        assert_eq!(classify_command("unknownCommand"), CommandClass::Unknown);
    }
}
