//! AC4.6 — Diverse double-compilation.
//!
//! Builds LexLean v2 through two independent paths and compares byte-for-byte.

use serde::{Deserialize, Serialize};

/// Result of diverse double-compilation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiverseCompilationResult {
    /// Whether both paths produced identical output.
    pub identical: bool,
    /// Whether path B was actually performed.
    pub performed: bool,
    /// Divergence localization if not identical.
    pub divergence: Option<DivergenceInfo>,
}

/// Information about a divergence between compilation paths.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DivergenceInfo {
    pub source_line: Option<String>,
    pub compiler_invocation: Option<String>,
    pub host_metadata_field: Option<String>,
    pub which_is_correct: WhichIsCorrect,
}

/// Which path produced correct output.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum WhichIsCorrect {
    PathA,
    PathB,
    Unresolved,
}

/// Run diverse double-compilation: compare LexLean v2A vs LexLean v2B.
pub fn run_diverse_compilation(
    path_a_outputs: &[u8],
    path_b_outputs: Option<&[u8]>,
) -> DiverseCompilationResult {
    match path_b_outputs {
        Some(path_b) => {
            let identical = path_a_outputs == path_b;
            DiverseCompilationResult {
                identical,
                performed: true,
                divergence: if identical {
                    None
                } else {
                    Some(DivergenceInfo {
                        source_line: None,
                        compiler_invocation: None,
                        host_metadata_field: None,
                        which_is_correct: WhichIsCorrect::Unresolved,
                    })
                },
            }
        }
        None => DiverseCompilationResult {
            identical: false,
            performed: false,
            divergence: None,
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_identical_outputs() {
        let a = b"hello world";
        let result = run_diverse_compilation(a, Some(a));
        assert!(result.identical);
        assert!(result.performed);
    }

    #[test]
    fn test_different_outputs() {
        let a = b"path a";
        let b = b"path b";
        let result = run_diverse_compilation(a, Some(b));
        assert!(!result.identical);
        assert!(result.performed);
        assert!(result.divergence.is_some());
    }

    #[test]
    fn test_path_b_not_performed() {
        let a = b"path a";
        let result = run_diverse_compilation(a, None);
        assert!(!result.identical);
        assert!(!result.performed);
    }
}
