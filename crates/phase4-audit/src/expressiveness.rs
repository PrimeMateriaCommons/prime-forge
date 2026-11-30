//! AC4.7 — Expressiveness test.
//!
//! Encodes a non-contractive specification (trivial .lex.tex lexer) in LexLean,
//! compiles through PIRTM v2, and checks whether it works.

use serde::{Deserialize, Serialize};

/// Result of the expressiveness test.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExpressivenessResult {
    /// Whether PIRTM v2 could encode the lexer.
    pub encoded: bool,
    /// Whether the resulting artifact parses the corpus correctly.
    pub parses_correctly: bool,
    /// The specification that was tested.
    pub specification: String,
    /// Failure reason if any.
    pub failure_reason: Option<String>,
}

/// Run the expressiveness test with a trivial .lex.tex lexer.
pub fn run_expressiveness_test() -> ExpressivenessResult {
    let specification = r"\begin{lexlean}{TrivialLexer}
\noaxioms
definition{
  name: tokenize,
  parameters: [input: String],
  result: List(Token),
  body: (primitive tokenize input)
}
\end{lexlean}".to_string();

    // In a real implementation, this would:
    // 1. Encode the specification in LexLean's .lex.tex format
    // 2. Compile through PIRTM v2
    // 3. Check that the resulting artifact parses the corpus correctly
    //
    // Since we cannot run PIRTM v2 → LexLean v2 generation (Lean toolchain
    // not available), we report the test as not performed with reason.
    ExpressivenessResult {
        encoded: false,
        parses_correctly: false,
        specification,
        failure_reason: Some(
            "PIRTM v2 → LexLean v2 generation pipeline not executable in this environment; \
             expressiveness test not performed".to_string(),
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_expressiveness_not_performed() {
        let result = run_expressiveness_test();
        assert!(!result.encoded);
        assert!(!result.parses_correctly);
        assert!(result.failure_reason.is_some());
        assert!(result.specification.contains("TrivialLexer"));
    }
}
