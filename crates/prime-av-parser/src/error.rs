use thiserror::Error;

/// Errors produced while parsing a `.av` transport record file.
#[derive(Debug, Error, PartialEq, Eq)]
pub enum AvError {
    #[error("Tokenizer error: {0}")]
    Tokenizer(String),

    #[error("Unexpected token: expected {expected}, found {found:?} at offset {offset}")]
    UnexpectedToken {
        expected: String,
        found: String,
        offset: usize,
    },

    #[error("Invalid hash at offset {offset}: expected 64 hex digits, got {got:?}")]
    InvalidHash { offset: usize, got: String },

    #[error("Missing required field '{field}' at offset {offset}")]
    MissingField { field: String, offset: usize },

    #[error("Unknown field '{field}' at offset {offset}")]
    UnknownField { field: String, offset: usize },

    #[error("Empty tensor block at offset {offset}")]
    EmptyTensorBlock { offset: usize },

    #[error("Trailing unparsed tokens starting at offset {offset}")]
    TrailingTokens { offset: usize },

    #[error("Expected '{expected}' at offset {offset}")]
    Expected { expected: String, offset: usize },
}

impl AvError {
    pub fn is_malformed(&self) -> bool {
        matches!(
            self,
            AvError::UnexpectedToken { .. }
                | AvError::InvalidHash { .. }
                | AvError::MissingField { .. }
                | AvError::UnknownField { .. }
                | AvError::EmptyTensorBlock { .. }
                | AvError::TrailingTokens { .. }
                | AvError::Expected { .. }
                | AvError::Tokenizer { .. }
        )
    }
}
