//! Validator for `.av.toml` manifests and `.av.lock` lockfiles (ADR-0036).
//!
//! Implements:
//! - Schema validation of `av.toml` against `schemas/av.toml.schema.json`
//! - Schema validation of `av.lock` against `schemas/av.lock.schema.json`
//! - Three-state lockfile machine: `pre-build` / `post-build` / `stale`
//! - State-dependent field rules (ADR-006 precedent)
//! - Two-layer pin: `content_hash` + `holo_hash` in post-build state

mod error;
mod validator;

pub use error::{AvLockfileError, LockfileState, LockfileValidationResult};
pub use validator::{validate_av_lock, validate_av_toml};
