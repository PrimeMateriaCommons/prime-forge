//! Dual Representation Principle
//!
//! Every measurable result has exactly two valid representations. Addition
//! and subtraction are the same operation viewed from opposite directions.
//! Multiplication and division are the same. This is a structural property
//! of measurement itself.
//!
//! The Shadow Twin: Each forward operator has a De Morgan dual. The inverted
//! form is not a separate system - it is the same system observed from the
//! opposite orientation.
//!
//! Shadow Validation as Drift Gate: An inverted engine cannot mask a failure
//! mode that the forward engine surfaces, and vice versa. That asymmetry is
//! the gate. To check an algorithm for drift, run it through its shadow twin.
//! The output of interest is not either result individually - it is the
//! distance between them.

pub mod dual;
pub mod divergence;
pub mod drift_gate;
pub mod shadow_twin;
pub mod types;
pub mod word_codec;

pub use dual::*;
pub use divergence::*;
pub use drift_gate::*;
pub use shadow_twin::*;
pub use types::*;
pub use word_codec::{parse_word, WordParseError};