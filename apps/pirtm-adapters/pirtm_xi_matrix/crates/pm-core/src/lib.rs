//! Phase Mirror civic core.
//!
//! The object is `Packet -> named | stopped`. A `ClaimPacket` is a closed
//! algebraic record. A total parse either produces one or produces
//! diagnostics. There is no third outcome, no partial credit, and no path that
//! guesses what the user meant.
//!
//! Invariants that hold by construction, not by convention:
//!
//! * `halt_silicon == false` for every reachable verdict.
//! * `is_receipt == false` for every reachable verdict.
//! * Unknown joins are false. A token absent from the closed lexicon is
//!   refused, never hashed into an operator.
//! * Every quantity a gate decides on is exact. No `f64` on the decision path.
//!
//! Layering, outermost first:
//!
//! | Layer | Module | Job |
//! |-------|--------|-----|
//! | boundary | [`packet`] | schema validation of untrusted input |
//! | transduce | [`transducer`] | `run()`, the seated transducer |
//! | compile | [`parser`], [`dialogue`] | total CNL parse, strata, retraction |
//! | govern | [`invariants`], [`moc`] | exact gates over operator words |
//! | ground | [`lexicon`], [`rational`] | closed anchor table, exact arithmetic |
//!
//! The dependency graph is acyclic in that order. [`gated`] sits outside it and
//! is reachable from none of the above.

#![forbid(unsafe_code)]
#![deny(missing_docs)]
#![deny(clippy::all)]

pub mod diagnostics;
pub mod dialogue;
pub mod gated;
pub mod invariants;
pub mod lexicon;
pub mod moc;
pub mod packet;
pub mod parser;
pub mod rational;
pub mod suggest;
pub mod transducer;

/// The seated transducer. Re-exported so a caller has one obvious entry point.
pub use transducer::{MetricReport, Verdict, run, run_with_lexicon};

/// Compile a raw CNL line against a frame. The step before `run`.
pub use parser::{Compiled, compile};

/// The ClaimPacket. The only accepted input.
pub use packet::ClaimPacket;

/// A conversation frame.
pub use dialogue::DialogueFrame;

/// Diagnostics, with their closed code set.
pub use diagnostics::{Code, Diagnostic, Diagnostics};

/// The closed lexical anchor table.
pub use lexicon::Class;
pub use suggest::Suggestion;

/// The number of diagnostic codes in the closed set. Used by the CLI to assert
/// that every code has a remedy and a test, and by CI to fail if one is added
/// without documentation.
pub const DIAGNOSTIC_CODE_COUNT: usize = 25;
