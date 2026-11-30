//! The lexical anchor table: a finite, injective, hash-bound map from CNL
//! tokens to prime-indexed operators.
//!
//! The table is loaded from `artifacts/cnl_lexicon_v0.txt` at compile time and
//! verified against its own declared `body-sha256` before a single token is
//! resolved. A tampered table is a build-time failure, not a runtime surprise.
//!
//! The prototype (`pirtm-apps::cnl::token_prime`) fell back to hashing any
//! unrecognised English word into the next prime. That made the lexicon
//! advisory: `deploy the frobnicated gizmo` compiled to a lawful operator word
//! and passed the gates. Here the table is closed. An unindexed token is
//! `PM_1_UnindexedToken` and there is no fallback. This is the single most
//! consequential change from the prototype.

use core::fmt;
use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::diagnostics::{Code, Diagnostic};
use crate::moc::Prime;

/// The lexicon source, embedded at compile time.
pub const LEXICON_SOURCE: &str = include_str!("../../../artifacts/cnl_lexicon_v0.txt");

/// Maximum accepted CNL line length in bytes.
pub const MAX_INPUT_BYTES: usize = 4096;

/// The semantic class of an anchor. Determines whether the token composes an
/// operator atom and where it may appear in prime-index order.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Class {
    /// A governing verb. Role rank 0.
    Verb,
    /// A target entity sector. Role rank 1.
    Sector,
    /// A bounded state parameter. Role rank 2.
    Param,
    /// A non-composing preposition or article. Never becomes an atom.
    Filler,
    /// A non-composing anaphor. Resolves to a prior stratum target.
    Anaphor,
    /// Maps to the strictly expansive prime 1 and is always refused.
    Expansive,
}

impl Class {
    /// Position in the canonical composition order, used by the Successor
    /// Predicate. `None` for non-composing classes.
    pub fn role_rank(self) -> Option<u32> {
        match self {
            Class::Verb => Some(0),
            Class::Sector => Some(1),
            Class::Param => Some(2),
            Class::Filler | Class::Anaphor | Class::Expansive => None,
        }
    }

    /// True when the token contributes an atom to the operator word.
    pub fn composes(self) -> bool {
        self.role_rank().is_some() || self == Class::Expansive
    }
}

/// One row of the anchor table.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Anchor {
    /// The lowercase token.
    pub token: String,
    /// The prime index it anchors to.
    pub prime: u64,
    /// Its semantic class.
    pub class: Class,
    /// True when the token shares its prime with a canonical anchor rather
    /// than defining it. Aliases are deliberately excluded from the prime-index
    /// adjacency graph so edit distance stays a metric on canonical anchors.
    pub alias: bool,
    /// Provenance note carried from the lexicon file.
    pub note: String,
}

/// A closed, hash-verified lexical anchor table.
#[derive(Debug, Clone)]
pub struct Lexicon {
    anchors: BTreeMap<String, Anchor>,
    /// Declared `body-sha256` from the header.
    pub declared_sha256: String,
    /// Recomputed `body-sha256` over the body bytes.
    pub actual_sha256: String,
}

impl fmt::Display for Lexicon {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(
            f,
            "Lexicon({} anchors, body-sha256={})",
            self.anchors.len(),
            &self.actual_sha256[..16]
        )
    }
}

/// Split the lexicon file into (header, body). The body is every byte after the
/// first blank line that terminates the header block.
fn split_header_body(raw: &str) -> (&str, &str) {
    match raw.find("\n\n") {
        Some(i) => (&raw[..i + 1], &raw[i + 2..]),
        None => (raw, ""),
    }
}

fn sha256_hex(bytes: &[u8]) -> String {
    let mut h = Sha256::new();
    h.update(bytes);
    hex::encode(h.finalize())
}

impl Lexicon {
    /// Parse and verify a lexicon from source text.
    ///
    /// Fails with `PM_10_LexiconIntegrity` on a hash mismatch, an unparseable
    /// row, a non-prime index, or a duplicate token. Prime uniqueness is
    /// enforced over *canonical* anchors: a row whose role ends in `.alias`
    /// must point at an existing canonical anchor of the same class, and it is
    /// excluded from [`Lexicon::by_prime`]. The expansive bucket at `Ap(1)` is
    /// the one prime that intentionally holds several tokens. Canonical
    /// injectivity is what makes prime-index edit distance a metric on the
    /// adjacency graph.
    pub fn parse(source: &str) -> Result<Lexicon, Diagnostic> {
        let (header, body) = split_header_body(source);

        let declared = header
            .lines()
            .find_map(|l| l.trim().strip_prefix("# body-sha256:"))
            .map(|v| v.trim().to_string())
            .ok_or_else(|| Code::PM_10_LexiconIntegrity.diagnostic("lexicon header declares no body-sha256"))?;

        if declared.len() != 64
            || !declared
                .bytes()
                .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
        {
            return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                "declared body-sha256 is not 64 lowercase hex characters: '{}'",
                declared
            )));
        }

        let actual = sha256_hex(body.as_bytes());
        if actual != declared {
            return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                "body-sha256 mismatch: declared {} but computed {}",
                declared, actual
            )));
        }

        let mut anchors: BTreeMap<String, Anchor> = BTreeMap::new();
        // Prime -> (canonical token, class). Only non-alias, non-expansive rows
        // populate this, so it is the prime-index adjacency graph.
        let mut by_prime: BTreeMap<u64, (String, Class)> = BTreeMap::new();

        for (lineno, raw_line) in body.lines().enumerate() {
            let line = raw_line.trim_end();
            if line.is_empty() || line.starts_with('#') {
                continue;
            }
            let fields: Vec<&str> = line.split('\t').collect();
            if fields.len() < 3 {
                return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                    "line {}: expected 3 tab-separated fields, got {}",
                    lineno + 1,
                    fields.len()
                )));
            }
            let (token, prime_str, role) = (fields[0], fields[1], fields[2]);
            let note = fields.get(3).copied().unwrap_or("");

            if token.is_empty()
                || !token
                    .bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
            {
                return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                    "line {}: token '{}' must be lowercase ascii word characters",
                    lineno + 1,
                    token
                )));
            }

            let prime: u64 = prime_str.parse().map_err(|_| {
                Code::PM_10_LexiconIntegrity.diagnostic(format!(
                    "line {}: prime '{}' is not an integer",
                    lineno + 1,
                    prime_str
                ))
            })?;

            if prime != 1 && Prime::new(prime).is_err() {
                return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                    "line {}: '{}' is not a prime index",
                    lineno + 1,
                    prime
                )));
            }

            let class = class_from_role(role).ok_or_else(|| {
                Code::PM_10_LexiconIntegrity.diagnostic(format!("line {}: unknown role '{}'", lineno + 1, role))
            })?;
            let is_alias = role.ends_with(".alias");

            if class == Class::Expansive && prime != 1 {
                return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                    "line {}: token '{}' has class expansive but prime {} (expansive tokens must map to Ap(1))",
                    lineno + 1,
                    token,
                    prime
                )));
            }
            if class != Class::Expansive && prime == 1 {
                return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                    "line {}: token '{}' maps to Ap(1) but is not expansive; the strictly expansive prime is the only multi-token bucket",
                    lineno + 1,
                    token
                )));
            }

            if let Some(existing) = anchors.get(token) {
                return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                    "line {}: token '{}' is declared twice (first at prime {})",
                    lineno + 1,
                    token,
                    existing.prime
                )));
            }

            if prime == 1 {
                // The expansive bucket. Any number of tokens; each is refused
                // by identity at parse time.
            } else if is_alias {
                match by_prime.get(&prime) {
                    Some((canonical, canonical_class)) if *canonical_class == class => {}
                    Some((canonical, _)) => {
                        return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                            "line {}: alias '{}' has class {:?} but its canonical '{}' at prime {} has a different class",
                            lineno + 1,
                            token,
                            class,
                            canonical,
                            prime
                        )));
                    }
                    None => {
                        return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                            "line {}: '{}' is marked an alias but no canonical anchor occupies prime {}",
                            lineno + 1,
                            token,
                            prime
                        )));
                    }
                }
            } else if let Some((other, _)) = by_prime.get(&prime) {
                return Err(Code::PM_10_LexiconIntegrity.diagnostic(format!(
                    "line {}: prime {} is bound to both '{}' and '{}'; the canonical anchor map must be injective (mark the second an alias with a '.alias' role if that is intended)",
                    lineno + 1,
                    prime,
                    other,
                    token
                )));
            } else {
                by_prime.insert(prime, (token.to_string(), class));
            }

            anchors.insert(
                token.to_string(),
                Anchor {
                    token: token.to_string(),
                    prime,
                    class,
                    alias: is_alias,
                    note: note.to_string(),
                },
            );
        }

        if anchors.is_empty() {
            return Err(Code::PM_10_LexiconIntegrity.diagnostic("lexicon body declares no anchors"));
        }

        Ok(Lexicon {
            anchors,
            declared_sha256: declared,
            actual_sha256: actual,
        })
    }

    /// The compile-time lexicon, verified. Panics at first use if the embedded
    /// file does not match its own hash, which is a build defect, not a runtime
    /// condition.
    pub fn embedded() -> &'static Lexicon {
        use std::sync::OnceLock;
        static CELL: OnceLock<Lexicon> = OnceLock::new();
        CELL.get_or_init(|| {
            Lexicon::parse(LEXICON_SOURCE)
                .expect("embedded CNL lexicon failed its own body-sha256 check; this is a build defect")
        })
    }

    /// Number of anchors.
    /// Number of anchors in the table.
    pub fn len(&self) -> usize {
        self.anchors.len()
    }

    /// True when the table holds no anchors, which the parser refuses.
    pub fn is_empty(&self) -> bool {
        self.anchors.is_empty()
    }

    /// Canonical, composable anchors in prime order, exactly one per prime.
    /// This is the pre-verified adjacency graph the suggestion engine walks.
    /// Aliases and the expansive bucket at `Ap(1)` are excluded, so every prime
    /// appears once and prime-index edit distance remains a metric.
    pub fn by_prime(&self) -> Vec<Anchor> {
        let mut v: Vec<Anchor> = self
            .anchors
            .values()
            .filter(|a| !a.alias && a.class != Class::Expansive)
            .cloned()
            .collect();
        v.sort_by_key(|a| a.prime);
        v
    }

    /// Look up a token. `None` means unindexed, and the caller must refuse.
    pub fn resolve(&self, token: &str) -> Option<Anchor> {
        self.anchors.get(token).cloned()
    }

    /// Every anchor of a given class, aliases included, in prime then token
    /// order. Used to enumerate the closed refusal set, not as the adjacency
    /// graph.
    pub fn of_class(&self, class: Class) -> Vec<Anchor> {
        let mut v: Vec<Anchor> = self.anchors.values().filter(|a| a.class == class).cloned().collect();
        v.sort_by(|a, b| a.prime.cmp(&b.prime).then_with(|| a.token.cmp(&b.token)));
        v
    }
}

fn class_from_role(role: &str) -> Option<Class> {
    let (prefix, _) = role.split_once('.')?;
    match prefix {
        "verb" => Some(Class::Verb),
        "sector" => Some(Class::Sector),
        "param" => Some(Class::Param),
        "filler" => match role {
            "filler.anaphor" => Some(Class::Anaphor),
            _ => Some(Class::Filler),
        },
        "expansive" => Some(Class::Expansive),
        _ => None,
    }
}

/// How a whitespace token was classified by the lexer.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", tag = "kind", content = "value")]
pub enum TokenKind {
    /// An indexed anchor.
    Anchor(String),
    /// A double-quoted entity name. The only open token class, and it never
    /// composes an operator atom. Requiring the author to quote it is what
    /// keeps the anchor table closed: a bare English word is still unindexed
    /// and still refused.
    Name(String),
    /// A decimal integer literal within the accepted range.
    Integer(i64),
    /// Punctuation stripped by normalisation.
    Punctuation(char),
}

/// A classified token with its source position.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Token {
    /// The normalised token text.
    pub text: String,
    /// Zero-based position in the normalised token sequence.
    pub position: usize,
    /// How the token was classified.
    pub kind: TokenKind,
}

/// The integer literal range. Bounded so a literal can never be used to smuggle
/// an unbounded quantity past the parameter gates.
/// Smallest accepted integer literal.
pub const LITERAL_MIN: i64 = 0;
/// Largest accepted integer literal.
pub const LITERAL_MAX: i64 = 1024;

/// Normalise a raw line and split it into tokens.
///
/// Normalisation: strip a UTF-8 BOM, split on ASCII whitespace while respecting
/// double quotes, drop trailing `,` `.` `;` `:` from unquoted tokens. Case is
/// folded to lowercase outside quotes because the anchor table is lowercase-only;
/// quoted entity names keep their case because two entities may differ only by
/// case. This is the only case handling in the system and it happens before
/// anchoring, not after.
pub fn normalise(input: &str) -> Result<Vec<String>, Diagnostic> {
    if input.len() > MAX_INPUT_BYTES {
        return Err(Code::PM_12_InputTooLong.diagnostic(format!(
            "input is {} bytes, limit is {}",
            input.len(),
            MAX_INPUT_BYTES
        )));
    }
    let trimmed = input.trim().trim_start_matches('\u{feff}');
    let mut out: Vec<String> = Vec::new();
    let mut cur = String::new();
    let mut in_quote = false;
    let mut quoted = false;

    for ch in trimmed.chars() {
        if in_quote {
            cur.push(ch);
            if ch == '"' {
                in_quote = false;
            }
            continue;
        }
        match ch {
            '"' => {
                in_quote = true;
                quoted = true;
                cur.push(ch);
            }
            c if c.is_whitespace() => {
                if !cur.is_empty() {
                    out.push(std::mem::take(&mut cur));
                }
                quoted = false;
            }
            c => {
                if quoted {
                    cur.push(c);
                } else {
                    cur.extend(c.to_lowercase());
                }
            }
        }
    }
    if in_quote {
        return Err(
            Code::PM_14_UnterminatedLiteral.diagnostic(format!("input ends inside a double-quoted literal: '{}'", cur))
        );
    }
    if !cur.is_empty() {
        out.push(cur);
    }

    for t in out.iter_mut() {
        if t.starts_with('"') {
            continue;
        }
        while t.ends_with(',') || t.ends_with('.') || t.ends_with(';') || t.ends_with(':') {
            t.pop();
        }
    }
    out.retain(|t| !t.is_empty());
    Ok(out)
}

/// Largest accepted quoted entity name in bytes, excluding the quotes.
pub const MAX_NAME_BYTES: usize = 64;

/// True when the token is a well-formed double-quoted entity name.
pub fn is_quoted_name(token: &str) -> Option<&str> {
    if token.len() < 3 || !token.starts_with('"') || !token.ends_with('"') {
        return None;
    }
    let inner = &token[1..token.len() - 1];
    if inner.is_empty() || inner.len() > MAX_NAME_BYTES {
        return None;
    }
    // Printable ASCII only, and no quote or backslash inside, so a name can
    // never smuggle a delimiter or an escape into the token stream.
    if !inner.bytes().all(|b| b.is_ascii_graphic() && b != b'"' && b != b'\\') {
        return None;
    }
    Some(inner)
}

/// Classify a normalised token. Total: every input is either an anchor, a quoted
/// name, an integer literal, a stripped punctuation mark, or unindexed.
pub fn classify(lexicon: &Lexicon, token: &str, position: usize) -> Result<Token, Diagnostic> {
    if let Some(anchor) = lexicon.resolve(token) {
        return Ok(Token {
            text: token.to_string(),
            position,
            kind: TokenKind::Anchor(anchor.token.clone()),
        });
    }
    if let Some(inner) = is_quoted_name(token) {
        return Ok(Token {
            text: token.to_string(),
            position,
            kind: TokenKind::Name(inner.to_string()),
        });
    }
    if is_decimal_integer(token) {
        let v: i64 = token.parse().map_err(|_| {
            Code::PM_6_NonIntegerLiteral.diagnostic(format!("'{}' is not a representable integer", token))
        })?;
        if !(LITERAL_MIN..=LITERAL_MAX).contains(&v) {
            return Err(Code::PM_6_NonIntegerLiteral.diagnostic(format!(
                "integer literal {} is outside the accepted range {}..={}",
                v, LITERAL_MIN, LITERAL_MAX
            )));
        }
        return Ok(Token {
            text: token.to_string(),
            position,
            kind: TokenKind::Integer(v),
        });
    }
    if token.chars().count() == 1 && !token.chars().next().unwrap().is_alphanumeric() {
        let c = token.chars().next().unwrap();
        return Ok(Token {
            text: token.to_string(),
            position,
            kind: TokenKind::Punctuation(c),
        });
    }
    Err(crate::moc::unindexed_token(token, position))
}

fn is_decimal_integer(t: &str) -> bool {
    !t.is_empty() && t.bytes().all(|b| b.is_ascii_digit())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lex() -> Lexicon {
        Lexicon::parse(LEXICON_SOURCE).expect("embedded lexicon must verify")
    }

    #[test]
    fn embedded_lexicon_verifies_its_own_hash() {
        let l = lex();
        assert_eq!(l.declared_sha256, l.actual_sha256);
        assert_eq!(l.declared_sha256.len(), 64);
    }

    #[test]
    fn embedded_lexicon_is_the_same_object_every_time() {
        let a = lex().actual_sha256.clone();
        let b = Lexicon::embedded().actual_sha256.clone();
        assert_eq!(a, b);
    }

    #[test]
    fn anchor_map_is_injective() {
        let l = lex();
        let mut primes = std::collections::BTreeSet::new();
        for a in l.by_prime() {
            assert!(primes.insert(a.prime), "prime {} bound twice", a.prime);
        }
    }

    #[test]
    fn roadmap_primes_are_present() {
        let l = lex();
        for (token, prime) in [
            ("deploy", 2u64),
            ("scale", 3),
            ("web-service", 5),
            ("database", 7),
            ("replicas", 11),
            ("destroy", 17),
            ("revoke", 19),
        ] {
            let a = l.resolve(token).unwrap_or_else(|| panic!("{} must be indexed", token));
            assert_eq!(a.prime, prime, "{} must map to Ap({})", token, prime);
        }
    }

    #[test]
    fn cancel_is_an_alias_of_revoke() {
        let l = lex();
        assert_eq!(l.resolve("cancel").unwrap().prime, 19);
        assert_eq!(l.resolve("cancel").unwrap().class, Class::Verb);
    }

    #[test]
    fn expansive_tokens_all_map_to_prime_one() {
        let l = lex();
        let exp = l.of_class(Class::Expansive);
        assert!(!exp.is_empty());
        for a in &exp {
            assert_eq!(a.prime, 1, "{} must map to Ap(1)", a.token);
        }
        for t in ["all", "not", "any", "every", "none", "without", "never"] {
            assert!(
                l.resolve(t).is_some(),
                "{} must be indexed so it can be refused by identity",
                t
            );
        }
    }

    #[test]
    fn fillers_do_not_compose() {
        let l = lex();
        for t in ["on", "with", "the", "to", "at"] {
            let a = l.resolve(t).unwrap();
            assert!(!a.class.composes(), "{} must not compose an atom", t);
            assert_eq!(a.class, Class::Filler);
        }
        assert_eq!(l.resolve("it").unwrap().class, Class::Anaphor);
        assert!(!l.resolve("it").unwrap().class.composes());
    }

    #[test]
    fn role_ranks_are_verb_sector_param() {
        assert_eq!(Class::Verb.role_rank(), Some(0));
        assert_eq!(Class::Sector.role_rank(), Some(1));
        assert_eq!(Class::Param.role_rank(), Some(2));
        assert_eq!(Class::Filler.role_rank(), None);
        assert_eq!(Class::Anaphor.role_rank(), None);
        assert_eq!(Class::Expansive.role_rank(), None);
    }

    #[test]
    fn tampered_body_fails_the_hash_check() {
        let tampered = LEXICON_SOURCE.replace("deploy\t2", "deploy\t3");
        let err = Lexicon::parse(&tampered).unwrap_err();
        assert_eq!(err.code, "PM_10_LexiconIntegrity");
        assert!(err.detail.contains("body-sha256 mismatch"));
    }

    #[test]
    fn missing_hash_header_is_refused() {
        let no_header = LEXICON_SOURCE.replace("# body-sha256:", "# hash:");
        let err = Lexicon::parse(&no_header).unwrap_err();
        assert_eq!(err.code, "PM_10_LexiconIntegrity");
    }

    #[test]
    fn duplicate_prime_is_refused() {
        // Rebuild a lexicon with a valid hash but a non-injective map.
        let body = "a\t2\tverb.construct\tx\nb\t2\tverb.scale\tx\n";
        let src = format!("# body-sha256: {}\n\n{}", sha256_hex(body.as_bytes()), body);
        let err = Lexicon::parse(&src).unwrap_err();
        assert_eq!(err.code, "PM_10_LexiconIntegrity");
        assert!(err.detail.contains("injective"));
    }

    #[test]
    fn non_prime_index_is_refused() {
        let body = "a\t4\tverb.construct\tx\n";
        let src = format!("# body-sha256: {}\n\n{}", sha256_hex(body.as_bytes()), body);
        let err = Lexicon::parse(&src).unwrap_err();
        assert!(err.detail.contains("not a prime index"));
    }

    #[test]
    fn expansive_token_on_a_non_one_prime_is_refused() {
        let body = "all\t5\texpansive.unbounded\tx\n";
        let src = format!("# body-sha256: {}\n\n{}", sha256_hex(body.as_bytes()), body);
        let err = Lexicon::parse(&src).unwrap_err();
        assert!(err.detail.contains("expansive tokens must map to Ap(1)"));
    }

    #[test]
    fn unknown_word_is_unindexed_not_hashed() {
        let l = lex();
        let err = classify(&l, "frobnicate", 0).unwrap_err();
        assert_eq!(err.code, "PM_1_UnindexedToken");
        assert!(err.detail.contains("frobnicate"));
    }

    #[test]
    fn normalise_folds_case_and_strips_punctuation() {
        assert_eq!(
            normalise("Deploy  web-service,").unwrap(),
            vec!["deploy", "web-service"]
        );
        assert_eq!(normalise("  DEPLOY\tcluster.\n").unwrap(), vec!["deploy", "cluster"]);
    }

    #[test]
    fn normalise_enforces_the_length_bound() {
        let long = "a".repeat(MAX_INPUT_BYTES + 1);
        let err = normalise(&long).unwrap_err();
        assert_eq!(err.code, "PM_12_InputTooLong");
    }

    #[test]
    fn integers_classify_within_range() {
        let l = lex();
        assert_eq!(classify(&l, "6", 0).unwrap().kind, TokenKind::Integer(6));
        let err = classify(&l, "1025", 0).unwrap_err();
        assert_eq!(err.code, "PM_6_NonIntegerLiteral");
    }

    #[test]
    fn classification_is_total_over_classifiable_input() {
        let l = lex();
        for t in ["deploy", "replicas", "6", "frobnicate", "@"] {
            let _ = classify(&l, t, 0);
        }
    }
}
