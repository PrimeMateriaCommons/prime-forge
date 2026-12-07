use thiserror::Error;

/// Errors produced while validating `.av.toml` manifests and `.av.lock` lockfiles.
#[derive(Debug, Error)]
pub enum AvLockfileError {
    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),

    #[error("TOML parse error at line {line}, col {col}: {message}")]
    TomlParse { line: usize, col: usize, message: String },

    #[error("JSON schema validation failed: {0}")]
    SchemaValidation(String),

    #[error("Lockfile is Malformed: {0}")]
    Malformed(String),

    #[error("Lockfile is Stale: {0}")]
    Stale(String),

    #[error("JSON error: {0}")]
    Json(#[from] serde_json::Error),
}

impl AvLockfileError {
    pub fn is_malformed(&self) -> bool {
        matches!(
            self,
            AvLockfileError::Malformed { .. } | AvLockfileError::SchemaValidation { .. }
        )
    }

    pub fn is_stale(&self) -> bool {
        matches!(self, AvLockfileError::Stale { .. })
    }
}

/// The detected state of an `av.lock` lockfile.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum LockfileState {
    PreBuild,
    PostBuild,
    Stale,
}

impl LockfileState {
    pub fn as_str(&self) -> &'static str {
        match self {
            LockfileState::PreBuild => "pre-build",
            LockfileState::PostBuild => "post-build",
            LockfileState::Stale => "stale",
        }
    }
}

/// Result of validating an `av.lock` lockfile: the detected state.
#[derive(Debug)]
pub struct LockfileValidationResult {
    pub state: LockfileState,
    pub attestation_present: bool,
}
