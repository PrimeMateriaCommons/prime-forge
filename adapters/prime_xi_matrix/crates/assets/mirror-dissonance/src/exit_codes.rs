//! Process exit codes for the Mirror Dissonance Oracle CLI.
//!
//! # This is a contract
//!
//! These numbers are intended to be consumed by CI gate configuration and by
//! the merge-group controller. They are not internal implementation details
//! and they must not be renumbered. Adding a code is permitted; repurposing
//! one is not.
//!
//! # No consumer yet
//!
//! As of this writing **nothing invokes this binary** and no crate in the
//! workspace depends on it. Several other packages in the tree are named
//! `mirror-dissonance` and are unrelated to this one; they do not read these
//! codes.
//!
//! That is stated here rather than left implied, because an earlier draft of
//! this file asserted a consumer that does not exist. A stability contract
//! written for callers who are not there is not yet a contract, and describing
//! one as though it were is the same defect the rest of this crate exists to
//! catch: a claim of coverage with nothing behind it.
//!
//! The consequence for the design is that the `no_evidence` /
//! `allow_no_artifacts` distinction currently reaches no automated path. It is
//! a human-facing diagnostic, readable from the report after a failure. That
//! is a conscious choice pending a consumer, not an accident.
//!
//! # One question decides the rest
//!
//! The only unresolved design question in this module is whether a future
//! orchestrator branches on specific codes (`if 64: retry; if 2: escalate`) or
//! treats the exit code as a boolean and reads the report for detail. The two
//! answers imply different code assignments:
//!
//! - Boolean consumer. The current assignment is correct. `no_evidence` rides in
//!   the report, and folding it into `64` would cost nothing, because no one
//!   is branching.
//! - Branching consumer. The current assignment loses the retry/escalate split,
//!   and `no_evidence` should be promoted to a distinct code, or carried on `64`
//!   with a separate `65`.
//!
//! There is no basis in the current tree for choosing, so the question stays
//! open and `no_evidence` is deliberately folded into `BLOCK` rather than
//! `USAGE`: `USAGE` is reserved for faults where no decision was produced, and
//! mixing "you supplied nothing" into it would blur that. Revisit this when the
//! first orchestrator lands, not before.
//!
//! # Two properties
//!
//! Two properties matter to a caller and are enforced by the tests below.
//!
//! **Non-zero means the decision was not a pass.** A caller that does not
//! understand the taxonomy can still be correct by treating anything other
//! than `PASS` as "do not merge".
//!
//! **Operational failure is distinguishable from a policy block.** `BLOCK` says
//! the repository has a finding, or could not be examined. `USAGE` says the
//! oracle could not render a decision at all. A gate that conflates them either
//! blocks every run on a misconfigured secret source, or reports an
//! unconfigured oracle as a clean repository. Both are the failure mode this
//! protocol exists to surface.

use crate::schemas::Outcome;

/// Repository satisfies the protocol. Merge may proceed.
pub const PASS: u8 = 0;

/// A finding exists that does not meet the blocking threshold, but the
/// protocol is not satisfied. Surfaced for visibility; does not by itself
/// stop a merge.
pub const WARN: u8 = 1;

/// A finding meets the blocking threshold, or the oracle could not examine the
/// repository at all. Merge must not proceed.
///
/// Two conditions map here. A threshold breach is a statement about the
/// repository. No evidence is a statement about the invocation, and it blocks
/// by default because a caller that cannot tell them apart from the exit code
/// would otherwise certify an unexamined repository. See `no_evidence` in the
/// report and `allow_no_artifacts` on `OracleInput` for the sanctioned
/// exception.
pub const BLOCK: u8 = 2;

/// The oracle could not reach a decision: bad invocation, unreadable or
/// malformed input, or a missing or invalid redaction secret.
///
/// `64` is `EX_USAGE` from `sysexits.h`. A missing nonce is a configuration
/// fault in the calling environment, and the CLI fails closed on it: a
/// redaction boundary that cannot be established does not degrade to "no
/// secrets were found", it refuses. Redacting nothing and reporting success
/// would be indistinguishable from a clean run.
pub const USAGE: u8 = 64;

/// Map a machine decision to its exit code.
///
/// Exhaustive over `Outcome` so that adding a variant breaks the build rather
/// than silently defaulting to a code no caller has been taught to read.
pub fn for_outcome(outcome: Outcome) -> u8 {
    match outcome {
        Outcome::Pass => PASS,
        Outcome::Warn => WARN,
        Outcome::Block => BLOCK,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_taxonomy_is_stable() {
        // Pinned numerically. A caller in CI already has these integers.
        assert_eq!(PASS, 0);
        assert_eq!(WARN, 1);
        assert_eq!(BLOCK, 2);
        assert_eq!(USAGE, 64);
    }

    #[test]
    fn only_pass_is_success() {
        for outcome in [Outcome::Pass, Outcome::Warn, Outcome::Block] {
            let code = for_outcome(outcome);
            assert_eq!(
                code == PASS,
                matches!(outcome, Outcome::Pass),
                "a caller treating only {code} as success disagrees with {outcome:?}"
            );
        }
    }

    #[test]
    fn operational_failure_never_collides_with_a_policy_decision() {
        // If USAGE ever equalled BLOCK, a misconfigured runner and a genuine
        // finding would be indistinguishable, and the misconfigured one is the
        // case an operator most needs to see as distinct.
        let codes = [PASS, WARN, BLOCK, USAGE];
        for (i, a) in codes.iter().enumerate() {
            for b in &codes[i + 1..] {
                assert_ne!(a, b, "exit codes collide");
            }
        }
    }
}
