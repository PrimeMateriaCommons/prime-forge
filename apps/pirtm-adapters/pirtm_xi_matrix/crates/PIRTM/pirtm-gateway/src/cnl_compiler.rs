//! # Controlled Natural Language (CNL) Semantic Compiler & Lexical Anchoring (ADR-0212)
//!
//! Production-grade implementation of the domain-specific CNL compiler for Phase Mirror / PIRTM:
//! - Lexical Anchor Table mapping canonical action tokens to prime numbers ($p \in \mathbb{P}$).
//! - Strict constitutional enforcement of `L0_08_PrimeOneForbidden` (prime 1 strictly prohibited).
//! - Deterministic parsing of intent statements into [`SymbolicMOCOp`] operator trees.
//! - Verification of primality, strict contractivity margins ($0 < \varepsilon < 1$), and capacity bounds.
//! - Seamless ingestion into [`crate::genius_v2::GeniusV2Workspace`].

use crate::exact_rational::ExactRational;
use crate::genius_v2::SymbolicMOCOp;
use serde::{Deserialize, Serialize};

/// Canonical Lexical Anchor mapping domain action verbs to prime numbers.
pub const LEXICAL_ANCHORS: &[(&str, u64)] = &[
    ("stabilize", 2),
    ("contract", 3),
    ("harmonize", 5),
    ("resonate", 7),
    ("halt", 11),
    ("measure", 13),
    ("entangle", 17),
    ("transpile", 19),
    ("project", 23),
];

/// Canonical target nouns recognized by the closed lexicon.
pub const TARGET_NOUNS: &[&str] = &[
    "state",
    "potential",
    "channel",
    "quiver",
    "resonance",
    "substrate",
    "leaf",
];

/// Allowed structural keywords in CNL syntax.
pub const STRUCTURAL_KEYWORDS: &[&str] = &[
    "on",
    "channel",
    "with",
    "margin",
    "bound",
    "ratio",
    "to",
    "at",
];

/// Strongly-typed error conditions for CNL compilation.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum CNLError {
    /// Token does not exist in the closed lexicon.
    UnknownLexicalToken(String),
    /// Prime 1 is strictly forbidden by constitutional invariant L0_08_PrimeOneForbidden.
    PrimeOneForbidden,
    /// Channel specified is not a prime number ($p \ge 2$).
    NonPrimeChannel(u64),
    /// Invalid grammatical structure.
    InvalidGrammar(String),
    /// Stability margin must be strictly contractive ($0 < \varepsilon < 1$).
    InvalidContractivityMargin,
    /// Empty input string.
    EmptyInput,
}

impl std::fmt::Display for CNLError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::UnknownLexicalToken(tok) => {
                write!(f, "Unknown token '{tok}' not present in closed lexicon")
            }
            Self::PrimeOneForbidden => {
                write!(f, "Invariant violation L0_08_PrimeOneForbidden: Prime index 1 is strictly expansive")
            }
            Self::NonPrimeChannel(p) => {
                write!(f, "Channel {p} is not an admissible prime number (p in P)")
            }
            Self::InvalidGrammar(msg) => {
                write!(f, "Invalid CNL grammatical structure: {msg}")
            }
            Self::InvalidContractivityMargin => {
                write!(f, "Stability margin must be strictly contractive (0 < num < den)")
            }
            Self::EmptyInput => write!(f, "Cannot compile empty CNL input"),
        }
    }
}

impl std::error::Error for CNLError {}

/// Verified output plan emitted by the CNL semantic compiler.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CompiledCNLPlan {
    /// Selected prime harmonic channel ($p \in \mathbb{P}$).
    pub prime_channel: u64,
    /// Canonical action verb extracted.
    pub action: String,
    /// Target noun extracted.
    pub target: String,
    /// Synthesized sequence of symbolic MOC operators.
    pub operators: Vec<SymbolicMOCOp>,
    /// Target stability margin $\varepsilon \in \mathbb{Q}$ ($0 < \varepsilon < 1$).
    pub target_stability_margin: ExactRational,
    /// Optional discrete capacity bound $\Lambda_m$.
    pub capacity_bound: Option<i64>,
    /// Lexical anchor mappings resolved during parsing.
    pub lexical_anchors: Vec<(String, u64)>,
}

/// Tokenizer token representation.
#[derive(Debug, Clone, PartialEq, Eq)]
enum Token {
    Word(String),
    Number(u64),
    Slash,
}

/// Resolves an action verb to its canonical prime anchor.
pub fn lookup_lexical_anchor(verb: &str) -> Option<u64> {
    let lower = verb.to_ascii_lowercase();
    for &(k, p) in LEXICAL_ANCHORS {
        if k == lower {
            return Some(p);
        }
    }
    None
}

/// Checks primality for small integers.
pub fn is_prime(n: u64) -> bool {
    if n < 2 {
        return false;
    }
    if n == 2 || n == 3 {
        return true;
    }
    if n % 2 == 0 || n % 3 == 0 {
        return false;
    }
    let mut i = 5;
    while i * i <= n {
        if n % i == 0 || n % (i + 2) == 0 {
            return false;
        }
        i += 6;
    }
    true
}

/// Tokenizes raw intent text into normalized tokens.
fn tokenize(input: &str) -> Result<Vec<Token>, CNLError> {
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return Err(CNLError::EmptyInput);
    }

    let mut tokens = Vec::new();
    let mut chars = trimmed.chars().peekable();

    while let Some(&c) = chars.peek() {
        if c.is_whitespace() || c == ',' {
            chars.next();
        } else if c == '/' {
            tokens.push(Token::Slash);
            chars.next();
        } else if c.is_ascii_digit() {
            let mut num_str = String::new();
            while let Some(&d) = chars.peek() {
                if d.is_ascii_digit() {
                    num_str.push(d);
                    chars.next();
                } else {
                    break;
                }
            }
            let n: u64 = num_str
                .parse()
                .map_err(|_| CNLError::InvalidGrammar("Integer overflow in token".to_string()))?;
            tokens.push(Token::Number(n));
        } else if c.is_alphabetic() || c == '-' || c == '_' {
            let mut word = String::new();
            while let Some(&w) = chars.peek() {
                if w.is_alphabetic() || w == '-' || w == '_' {
                    word.push(w);
                    chars.next();
                } else {
                    break;
                }
            }
            tokens.push(Token::Word(word.to_ascii_lowercase()));
        } else {
            return Err(CNLError::UnknownLexicalToken(c.to_string()));
        }
    }

    Ok(tokens)
}

/// Compiles natural language intent into a verified [`CompiledCNLPlan`].
pub fn compile_cnl(input: &str) -> Result<CompiledCNLPlan, CNLError> {
    let tokens = tokenize(input)?;

    if tokens.is_empty() {
        return Err(CNLError::EmptyInput);
    }

    // Step 1: Extract action verb
    let (action_verb, prime_from_action) = match &tokens[0] {
        Token::Word(w) => {
            if let Some(p) = lookup_lexical_anchor(w) {
                (w.clone(), p)
            } else {
                return Err(CNLError::UnknownLexicalToken(w.clone()));
            }
        }
        _ => {
            return Err(CNLError::InvalidGrammar(
                "Statement must begin with a canonical action verb".to_string(),
            ))
        }
    };

    // Step 2: Extract target noun
    if tokens.len() < 2 {
        return Err(CNLError::InvalidGrammar(
            "Action verb must be followed by a target noun".to_string(),
        ));
    }

    let target_noun = match &tokens[1] {
        Token::Word(w) => {
            if TARGET_NOUNS.contains(&w.as_str()) {
                w.clone()
            } else {
                return Err(CNLError::UnknownLexicalToken(w.clone()));
            }
        }
        _ => {
            return Err(CNLError::InvalidGrammar(
                "Action verb must be followed by a target noun".to_string(),
            ))
        }
    };

    // Step 3: Scan modifiers (channel, margin, bound)
    let mut explicit_channel: Option<u64> = None;
    let mut margin_num: i64 = 1;
    let mut margin_den: u64 = 10;
    let mut capacity_bound: Option<i64> = None;

    let mut idx = 2;
    while idx < tokens.len() {
        match &tokens[idx] {
            Token::Word(w) if w == "on" => {
                idx += 1;
                if idx < tokens.len() {
                    if let Token::Word(next_w) = &tokens[idx] {
                        if next_w == "channel" {
                            idx += 1;
                        }
                    }
                }
                if idx < tokens.len() {
                    if let Token::Number(ch) = tokens[idx] {
                        explicit_channel = Some(ch);
                        idx += 1;
                    } else {
                        return Err(CNLError::InvalidGrammar(
                            "Expected channel number after 'on'".to_string(),
                        ));
                    }
                }
            }
            Token::Word(w) if w == "channel" => {
                idx += 1;
                if idx < tokens.len() {
                    if let Token::Number(ch) = tokens[idx] {
                        explicit_channel = Some(ch);
                        idx += 1;
                    } else {
                        return Err(CNLError::InvalidGrammar(
                            "Expected channel number after 'channel'".to_string(),
                        ));
                    }
                }
            }
            Token::Word(w) if w == "with" => {
                idx += 1;
            }
            Token::Word(w) if w == "margin" || w == "ratio" => {
                idx += 1;
                if idx < tokens.len() {
                    if let Token::Number(n) = tokens[idx] {
                        margin_num = n as i64;
                        idx += 1;
                        if idx < tokens.len() && tokens[idx] == Token::Slash {
                            idx += 1;
                            if idx < tokens.len() {
                                if let Token::Number(d) = tokens[idx] {
                                    margin_den = d;
                                    idx += 1;
                                } else {
                                    return Err(CNLError::InvalidGrammar(
                                        "Expected denominator after '/' in margin".to_string(),
                                    ));
                                }
                            }
                        }
                    }
                }
            }
            Token::Word(w) if w == "bound" => {
                idx += 1;
                if idx < tokens.len() {
                    if let Token::Number(b) = tokens[idx] {
                        capacity_bound = Some(b as i64);
                        idx += 1;
                    } else {
                        return Err(CNLError::InvalidGrammar(
                            "Expected bound value after 'bound'".to_string(),
                        ));
                    }
                }
            }
            Token::Word(w) => {
                if !STRUCTURAL_KEYWORDS.contains(&w.as_str()) {
                    return Err(CNLError::UnknownLexicalToken(w.clone()));
                }
                idx += 1;
            }
            _ => {
                idx += 1;
            }
        }
    }

    // Constitutional Invariant L0_08_PrimeOneForbidden check
    let channel = explicit_channel.unwrap_or(prime_from_action);
    if channel == 1 {
        return Err(CNLError::PrimeOneForbidden);
    }
    if !is_prime(channel) {
        return Err(CNLError::NonPrimeChannel(channel));
    }

    // Verify margin contractivity
    if margin_den == 0 || margin_num <= 0 || (margin_num as u64) >= margin_den {
        return Err(CNLError::InvalidContractivityMargin);
    }

    let target_stability_margin =
        ExactRational::new(margin_num, margin_den).map_err(|_| CNLError::InvalidContractivityMargin)?;

    // Build synthesized MOC operator tree
    let mut operators = vec![
        SymbolicMOCOp::PrimeFactor {
            prime: channel,
            exponent: 1,
        },
        SymbolicMOCOp::TensorContract { dimension: 0 },
    ];

    if action_verb == "project" {
        operators.push(SymbolicMOCOp::AceProjector {
            subspace: channel as u32,
        });
    }

    let mut resolved_anchors = vec![(action_verb.clone(), prime_from_action)];
    if let Some(ch) = explicit_channel {
        if ch != prime_from_action {
            resolved_anchors.push(("explicit_channel".to_string(), ch));
        }
    }

    Ok(CompiledCNLPlan {
        prime_channel: channel,
        action: action_verb,
        target: target_noun,
        operators,
        target_stability_margin,
        capacity_bound,
        lexical_anchors: resolved_anchors,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_lexical_anchor_lookup() {
        assert_eq!(lookup_lexical_anchor("contract"), Some(3));
        assert_eq!(lookup_lexical_anchor("stabilize"), Some(2));
        assert_eq!(lookup_lexical_anchor("harmonize"), Some(5));
        assert_eq!(lookup_lexical_anchor("halt"), Some(11));
        assert_eq!(lookup_lexical_anchor("unknown_verb"), None);
    }

    #[test]
    fn test_prime_one_forbidden() {
        let err = compile_cnl("contract state on channel 1").unwrap_err();
        assert_eq!(err, CNLError::PrimeOneForbidden);
    }

    #[test]
    fn test_composite_channel_rejected() {
        let err = compile_cnl("contract state on channel 4").unwrap_err();
        assert_eq!(err, CNLError::NonPrimeChannel(4));
    }

    #[test]
    fn test_out_of_lexicon_rejected() {
        let err = compile_cnl("deploy arbitrary model").unwrap_err();
        assert_eq!(err, CNLError::UnknownLexicalToken("deploy".to_string()));
    }

    #[test]
    fn test_valid_simple_compile() {
        let plan = compile_cnl("contract state").expect("Simple contract state should compile");
        assert_eq!(plan.prime_channel, 3);
        assert_eq!(plan.action, "contract");
        assert_eq!(plan.target, "state");
        assert_eq!(plan.target_stability_margin, ExactRational::new(1, 10).unwrap());
        assert_eq!(plan.operators.len(), 2);
    }

    #[test]
    fn test_valid_full_specification() {
        let plan = compile_cnl("stabilize potential on channel 5 with margin 1/20 with bound 500")
            .expect("Full specification should compile");
        assert_eq!(plan.prime_channel, 5);
        assert_eq!(plan.action, "stabilize");
        assert_eq!(plan.target, "potential");
        assert_eq!(plan.target_stability_margin, ExactRational::new(1, 20).unwrap());
        assert_eq!(plan.capacity_bound, Some(500));
    }

    #[test]
    fn test_invalid_contractivity_margin() {
        let err = compile_cnl("contract state with margin 10/10").unwrap_err();
        assert_eq!(err, CNLError::InvalidContractivityMargin);

        let err2 = compile_cnl("contract state with margin 12/10").unwrap_err();
        assert_eq!(err2, CNLError::InvalidContractivityMargin);
    }

    #[test]
    fn test_project_operator_synthesis() {
        let plan = compile_cnl("project substrate on channel 7").expect("Project should compile");
        assert_eq!(plan.prime_channel, 7);
        assert_eq!(plan.operators.len(), 3);
        assert_eq!(
            plan.operators[2],
            SymbolicMOCOp::AceProjector { subspace: 7 }
        );
    }
}
