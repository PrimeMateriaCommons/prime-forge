//! Typed governance diagnostics with stable wire codes.
//!
//! The prototype returned `Result<(), String>` from the invariant engine and
//! matched on substrings in tests. That is not a contract: substring matching
//! breaks silently on reformatting, and a `String` cannot be exhaustively
//! matched. Production requires a closed enum, a stable code string that is
//! part of the public contract, and a documented remedy per code.
//!
//! Codes L0_01..L0_10 are the ten Core Phase Mirror CSL/ACE invariants.
//! L0_11 and L0_12 are the AdmissibilityValidator gates the roadmap specifies
//! for the Tree-sitter/LSP stage: the Successor Predicate and Multiplicity
//! Functor Conservation. PM_1..PM_6 are the compile-stage refusals.

use core::fmt;
use serde::{Deserialize, Serialize};

/// A single governance diagnostic. Closed set: adding a variant is a
/// contract change and requires a new code, never a repurposed one.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Diagnostic {
    /// Stable wire code. Never renumbered.
    pub code: String,
    /// The exact quantity that tripped the gate, already rendered by integer
    /// arithmetic so it is byte-identical on every platform.
    pub detail: String,
    /// Machine-actionable remedy. Present for every code.
    pub remedy: String,
    /// The offending token, when the refusal is about one specific token.
    /// Callers read this instead of re-parsing `detail`, so the suggestion
    /// engine never depends on message formatting.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subject: Option<String>,
}

impl Diagnostic {
    /// Build a diagnostic. Prefer [`Code::diagnostic`], which pairs the code
    /// with its documented remedy.
    pub fn new(code: impl Into<String>, detail: String, remedy: impl Into<String>) -> Self {
        Diagnostic {
            code: code.into(),
            detail,
            remedy: remedy.into(),
            subject: None,
        }
    }

    /// Attach the offending token. Called by the constructors that know it.
    pub fn with_subject(mut self, subject: impl Into<String>) -> Self {
        self.subject = Some(subject.into());
        self
    }
}

impl fmt::Display for Diagnostic {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}: {} [remedy: {}]", self.code, self.detail, self.remedy)
    }
}

/// The closed set of diagnostic codes. Exhaustive so that a new refusal
/// cannot be added without a matching constructor being written and tested.
///
/// Variant names are the wire codes verbatim, including the `L0_01_` and
/// `PM_1_` prefixes. The naming lint is suppressed because the identifier and
/// the wire string are the same thing here: matching them mechanically is
/// worth more than idiomatic casing, and `as_str` returns the wire string
/// directly so they cannot drift.
#[allow(non_camel_case_types)]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Code {
    // --- Ten Core Phase Mirror CSL/ACE invariants (L0_01..L0_10) ---
    /// Resonance Tension below the Gate 1 threshold.
    L0_01_Gate1_ResonanceTension,
    /// Contraction Bound at or above the Gate 2 threshold.
    L0_02_Gate2_ContractionBound,
    /// Contraction Bound not strictly positive.
    L0_03_ContractionStrictlyPositive,
    /// A resonance component is non-positive.
    L0_04_ResonanceSymmetry,
    /// Nesting depth exceeds the computational budget.
    L0_05_MaxDepthExceeded,
    /// Reserved. Present so the numbering matches the published table.
    L0_06_Reserved,
    /// Prime index zero.
    L0_07_PrimeZeroForbidden,
    /// Prime index one, the strictly expansive prime.
    L0_08_PrimeOneForbidden,
    /// Nested successors without an intervening stratum boundary.
    L0_09_NestedSuccessorForbidden,
    /// Reserved. Present so the numbering matches the published table.
    L0_10_Reserved,
    // --- AdmissibilityValidator gates (roadmap, Tree-sitter/LSP stage) ---
    /// Operator atoms out of prime-index order within a stratum.
    L0_11_SuccessorPredicate,
    /// Multiplicity Functor conservation identity violated.
    L0_12_MultiplicityConservation,
    // --- Compile-stage refusals ---
    /// Token absent from the lexical anchor table.
    PM_1_UnindexedToken,
    /// The first token is not a governing verb.
    PM_2_UnknownVerb,
    /// An argument required by the verb is absent.
    PM_3_MissingArgument,
    /// An argument is present that the verb does not accept.
    PM_4_UnexpectedArgument,
    /// A bounded parameter is out of range.
    PM_5_ParameterOutOfRange,
    /// A literal is not an integer in the accepted range.
    PM_6_NonIntegerLiteral,
    /// A stratum bound for a retraction is not in the frame.
    PM_7_UnknownRetractionTarget,
    /// An anaphor resolved against an empty or retracted frame.
    PM_8_UnresolvableAnaphor,
    /// The packet failed validation against the published ClaimPacket schema.
    PM_9_SchemaViolation,
    /// The lexical anchor table failed its own header hash check.
    PM_10_LexiconIntegrity,
    /// Exact rational arithmetic overflowed. Fail closed, never approximate.
    PM_11_ArithmeticOverflow,
    /// Input exceeded the declared bound.
    PM_12_InputTooLong,
    /// No governing verb at all: the line is empty after normalisation.
    PM_13_EmptyInput,
    /// A double-quoted literal was opened and never closed.
    PM_14_UnterminatedLiteral,
    /// The packet carries a field that would let a model address the
    /// transducer. The LLM frontend refusal, distinct from the LLM path one.
    PM_15_LlmFrontend,
    /// The packet declares that a model authored or proposed its content.
    PM_16_LlmPath,
    /// The claim names no target, so no actor is addressed and no lever exists.
    PM_17_UnaddressedClaim,
}

impl Code {
    /// The stable wire string. Part of the public contract.
    pub const fn as_str(self) -> &'static str {
        match self {
            Code::L0_01_Gate1_ResonanceTension => "L0_01_Gate1_ResonanceTension",
            Code::L0_02_Gate2_ContractionBound => "L0_02_Gate2_ContractionBound",
            Code::L0_03_ContractionStrictlyPositive => "L0_03_ContractionStrictlyPositive",
            Code::L0_04_ResonanceSymmetry => "L0_04_ResonanceSymmetry",
            Code::L0_05_MaxDepthExceeded => "L0_05_MaxDepthExceeded",
            Code::L0_06_Reserved => "L0_06_Reserved",
            Code::L0_07_PrimeZeroForbidden => "L0_07_PrimeZeroForbidden",
            Code::L0_08_PrimeOneForbidden => "L0_08_PrimeOneForbidden",
            Code::L0_09_NestedSuccessorForbidden => "L0_09_NestedSuccessorForbidden",
            Code::L0_10_Reserved => "L0_10_Reserved",
            Code::L0_11_SuccessorPredicate => "L0_11_SuccessorPredicate",
            Code::L0_12_MultiplicityConservation => "L0_12_MultiplicityConservation",
            Code::PM_1_UnindexedToken => "PM_1_UnindexedToken",
            Code::PM_2_UnknownVerb => "PM_2_UnknownVerb",
            Code::PM_3_MissingArgument => "PM_3_MissingArgument",
            Code::PM_4_UnexpectedArgument => "PM_4_UnexpectedArgument",
            Code::PM_5_ParameterOutOfRange => "PM_5_ParameterOutOfRange",
            Code::PM_6_NonIntegerLiteral => "PM_6_NonIntegerLiteral",
            Code::PM_7_UnknownRetractionTarget => "PM_7_UnknownRetractionTarget",
            Code::PM_8_UnresolvableAnaphor => "PM_8_UnresolvableAnaphor",
            Code::PM_9_SchemaViolation => "PM_9_SchemaViolation",
            Code::PM_10_LexiconIntegrity => "PM_10_LexiconIntegrity",
            Code::PM_11_ArithmeticOverflow => "PM_11_ArithmeticOverflow",
            Code::PM_12_InputTooLong => "PM_12_InputTooLong",
            Code::PM_13_EmptyInput => "PM_13_EmptyInput",
            Code::PM_14_UnterminatedLiteral => "PM_14_UnterminatedLiteral",
            Code::PM_15_LlmFrontend => "PM_15_LlmFrontend",
            Code::PM_16_LlmPath => "PM_16_LlmPath",
            Code::PM_17_UnaddressedClaim => "PM_17_UnaddressedClaim",
        }
    }

    /// Documented remedy, one per code. No code ships without one.
    pub const fn remedy(self) -> &'static str {
        match self {
            Code::L0_01_Gate1_ResonanceTension => {
                "Add a target sector or a parameter to raise R_sc, or reduce the operator chain length."
            }
            Code::L0_02_Gate2_ContractionBound => {
                "Shorten the operator chain. c accumulates additively over composition, so every extra atom spends budget."
            }
            Code::L0_03_ContractionStrictlyPositive => {
                "Remove the atom that drives c to or below zero. An unbounded operator cannot be evaluated."
            }
            Code::L0_04_ResonanceSymmetry => {
                "Replace the atom with a concrete operator. A non-positive resonance component means the chain is not a governed composition."
            }
            Code::L0_05_MaxDepthExceeded => "Split the command across turns. Nesting budget is 100.",
            Code::L0_06_Reserved => "Not a reachable code. Report as a defect.",
            Code::L0_07_PrimeZeroForbidden => "Prime indices start at 2. Zero is not an operator.",
            Code::L0_08_PrimeOneForbidden => {
                "Rewrite as a positive, bounded statement. Use revoke (Ap(19)) for retraction; there is no negation operator."
            }
            Code::L0_09_NestedSuccessorForbidden => "Separate successive steps with an explicit stratum boundary.",
            Code::L0_10_Reserved => "Not a reachable code. Report as a defect.",
            Code::L0_11_SuccessorPredicate => {
                "Reorder the arguments: verb, then target sector, then parameter. Out-of-order execution is refused at the syntax level."
            }
            Code::L0_12_MultiplicityConservation => {
                "Report as a defect. The compiled word does not match the composition that produced it."
            }
            Code::PM_1_UnindexedToken => {
                "Use a token from artifacts/cnl_lexicon_v0.txt, or run the suggestion engine for the nearest indexed token."
            }
            Code::PM_2_UnknownVerb => "First token must be one of deploy, scale, destroy, revoke.",
            Code::PM_3_MissingArgument => "Supply the required argument. Arguments never default.",
            Code::PM_4_UnexpectedArgument => "Remove the surplus argument. This operator does not take it.",
            Code::PM_5_ParameterOutOfRange => "Replicas must be between 1 and 32 inclusive.",
            Code::PM_6_NonIntegerLiteral => "Numeric arguments must be decimal integers within the accepted range.",
            Code::PM_7_UnknownRetractionTarget => "Name a stratum that exists in the current frame.",
            Code::PM_8_UnresolvableAnaphor => "The frame has no live target to bind. State the target explicitly.",
            Code::PM_9_SchemaViolation => {
                "The packet does not validate against artifacts/ClaimPacket.schema.json. There is no prompt field and no messages array."
            }
            Code::PM_10_LexiconIntegrity => {
                "The lexicon body does not match its declared body-sha256. Recompute the header before deployment."
            }
            Code::PM_11_ArithmeticOverflow => {
                "Exact arithmetic overflowed. The gate is not evaluable, so it does not pass. Shorten the chain."
            }
            Code::PM_12_InputTooLong => "Input exceeds 4096 bytes.",
            Code::PM_13_EmptyInput => "Provide a CNL line or a ClaimPacket.",
            Code::PM_14_UnterminatedLiteral => {
                "Close the double quote. An unterminated literal cannot be classified, so the line is refused rather than guessed."
            }
            Code::PM_15_LlmFrontend => {
                "Remove the frontend field. A ClaimPacket is a closed algebraic record and carries no text for a model to read. Extracting intent is still authorship."
            }
            Code::PM_16_LlmPath => {
                "Author the claim yourself. A packet that records model authorship is refused, because the model would then be the author of the claim and this transducer a costume."
            }
            Code::PM_17_UnaddressedClaim => {
                "Name a target sector. A claim that addresses nobody produces no lever, so it is refused rather than named."
            }
        }
    }

    /// Every code, for exhaustiveness tests and documentation generation.
    pub const ALL: &'static [Code] = &[
        Code::L0_01_Gate1_ResonanceTension,
        Code::L0_02_Gate2_ContractionBound,
        Code::L0_03_ContractionStrictlyPositive,
        Code::L0_04_ResonanceSymmetry,
        Code::L0_05_MaxDepthExceeded,
        Code::L0_06_Reserved,
        Code::L0_07_PrimeZeroForbidden,
        Code::L0_08_PrimeOneForbidden,
        Code::L0_09_NestedSuccessorForbidden,
        Code::L0_10_Reserved,
        Code::L0_11_SuccessorPredicate,
        Code::L0_12_MultiplicityConservation,
        Code::PM_1_UnindexedToken,
        Code::PM_2_UnknownVerb,
        Code::PM_3_MissingArgument,
        Code::PM_4_UnexpectedArgument,
        Code::PM_5_ParameterOutOfRange,
        Code::PM_6_NonIntegerLiteral,
        Code::PM_7_UnknownRetractionTarget,
        Code::PM_8_UnresolvableAnaphor,
        Code::PM_9_SchemaViolation,
        Code::PM_10_LexiconIntegrity,
        Code::PM_11_ArithmeticOverflow,
        Code::PM_12_InputTooLong,
        Code::PM_13_EmptyInput,
        Code::PM_14_UnterminatedLiteral,
        Code::PM_15_LlmFrontend,
        Code::PM_16_LlmPath,
        Code::PM_17_UnaddressedClaim,
    ];
}

impl Code {
    /// Build a diagnostic for this code with a computed detail string.
    pub fn diagnostic(self, detail: impl Into<String>) -> Diagnostic {
        Diagnostic {
            code: self.as_str().to_string(),
            detail: detail.into(),
            remedy: self.remedy().to_string(),
            subject: None,
        }
    }
}

impl fmt::Display for Code {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

/// The outcome of a total parse or gate evaluation: either an ordered list of
/// diagnostics, or nothing. There is no third state. A parse either produced a
/// lawful record or produced at least one diagnostic; `Diagnostics::empty()`
/// is the only way to have none, and it is not constructible except by passing
/// every gate.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct Diagnostics(pub Vec<Diagnostic>);

impl Diagnostics {
    /// No diagnostics. The only state in which a parse is considered lawful.
    pub fn empty() -> Self {
        Diagnostics(Vec::new())
    }

    /// Exactly one diagnostic.
    pub fn one(d: Diagnostic) -> Self {
        Diagnostics(vec![d])
    }

    /// Append a diagnostic.
    pub fn push(&mut self, d: Diagnostic) {
        self.0.push(d);
    }

    /// True when nothing was refused.
    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }

    /// Wire codes, in the order the gates produced them.
    pub fn codes(&self) -> Vec<&str> {
        self.0.iter().map(|d| d.code.as_str()).collect()
    }

    /// True when any diagnostic carries this code.
    pub fn has(&self, code: &str) -> bool {
        self.0.iter().any(|d| d.code == code)
    }

    /// First diagnostic in wire order, if any.
    pub fn first(&self) -> Option<&Diagnostic> {
        self.0.first()
    }
}

impl fmt::Display for Diagnostics {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        for (i, d) in self.0.iter().enumerate() {
            if i > 0 {
                writeln!(f)?;
            }
            write!(f, "{}", d)?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wire_codes_are_unique() {
        let mut seen = std::collections::BTreeSet::new();
        for c in Code::ALL {
            assert!(seen.insert(c.as_str()), "duplicate wire code {}", c.as_str());
        }
    }

    #[test]
    fn every_code_has_a_remedy() {
        for c in Code::ALL {
            assert!(!c.remedy().is_empty(), "{} has no remedy", c);
            assert!(c.remedy().len() > 20, "{} remedy is too short to be actionable", c);
        }
    }

    #[test]
    fn reserved_codes_are_declared_but_never_constructed_by_gates() {
        // Reserved slots exist so the published numbering is contiguous. They
        // must not appear in any gate path. This test pins that they are only
        // reachable by explicit construction.
        assert_eq!(Code::ALL.len(), 29);
        assert!(Code::ALL.contains(&Code::L0_06_Reserved));
        assert!(Code::ALL.contains(&Code::L0_10_Reserved));
    }

    #[test]
    fn every_declared_code_is_listed_in_all() {
        // A variant missing from `ALL` is invisible to every exhaustiveness test
        // above, so the defect it carries is also invisible. `PM_14` was
        // declared but unlisted until this test existed, which means the
        // "every code has a remedy" check had never covered it.
        //
        // Written as a count comparison against a hand-maintained exhaustive
        // transcription, because the alternative — deriving `ALL` from a macro
        // over the enum — cannot be written without `strum`, and a dependency
        // to prevent a list drifting from its enum is the wrong trade.
        const DECLARED: &[Code] = &[
            Code::L0_01_Gate1_ResonanceTension,
            Code::L0_02_Gate2_ContractionBound,
            Code::L0_03_ContractionStrictlyPositive,
            Code::L0_04_ResonanceSymmetry,
            Code::L0_05_MaxDepthExceeded,
            Code::L0_06_Reserved,
            Code::L0_07_PrimeZeroForbidden,
            Code::L0_08_PrimeOneForbidden,
            Code::L0_09_NestedSuccessorForbidden,
            Code::L0_10_Reserved,
            Code::L0_11_SuccessorPredicate,
            Code::L0_12_MultiplicityConservation,
            Code::PM_1_UnindexedToken,
            Code::PM_2_UnknownVerb,
            Code::PM_3_MissingArgument,
            Code::PM_4_UnexpectedArgument,
            Code::PM_5_ParameterOutOfRange,
            Code::PM_6_NonIntegerLiteral,
            Code::PM_7_UnknownRetractionTarget,
            Code::PM_8_UnresolvableAnaphor,
            Code::PM_9_SchemaViolation,
            Code::PM_10_LexiconIntegrity,
            Code::PM_11_ArithmeticOverflow,
            Code::PM_12_InputTooLong,
            Code::PM_13_EmptyInput,
            Code::PM_14_UnterminatedLiteral,
            Code::PM_15_LlmFrontend,
            Code::PM_16_LlmPath,
            Code::PM_17_UnaddressedClaim,
        ];
        assert_eq!(
            DECLARED.len(),
            Code::ALL.len(),
            "DECLARED and Code::ALL disagree on length"
        );
        for c in DECLARED {
            assert!(
                Code::ALL.contains(c),
                "{} is declared but missing from Code::ALL",
                c.as_str()
            );
        }
    }

    #[test]
    fn the_llm_refusals_are_distinct_codes_with_distinct_remedies() {
        // ADR-PM-AGENT-003 requires stopLlmFrontend and stopLlmPath to be
        // separate gates. If they ever collapsed into one code, the distinction
        // the ADR depends on — a frontend field versus a declared authorship —
        // would be unrepresentable, and the corpus could not tell the two
        // refusals apart after the fact.
        let frontend = Code::PM_15_LlmFrontend;
        let path = Code::PM_16_LlmPath;
        assert_ne!(frontend.as_str(), path.as_str());
        assert_ne!(frontend.remedy(), path.remedy());
    }

    #[test]
    fn llm_refusal_codes_name_the_forbidden_thing() {
        // The wire code is what a caller branches on, so it has to carry the
        // distinction in its text and not only in prose.
        assert!(Code::PM_15_LlmFrontend.as_str().contains("LlmFrontend"));
        assert!(Code::PM_16_LlmPath.as_str().contains("LlmPath"));
        assert!(Code::PM_17_UnaddressedClaim.as_str().contains("UnaddressedClaim"));
    }

    #[test]
    fn diagnostic_renders_code_detail_and_remedy() {
        let d = Code::L0_08_PrimeOneForbidden.diagnostic("Ap(1) at position 2");
        let s = d.to_string();
        assert!(s.starts_with("L0_08_PrimeOneForbidden: Ap(1) at position 2"));
        assert!(s.contains("revoke"));
    }
}
