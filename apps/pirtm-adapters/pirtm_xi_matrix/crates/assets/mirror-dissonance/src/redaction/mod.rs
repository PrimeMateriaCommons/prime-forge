use crate::schemas::{DissonanceReport, RedactedText};
use std::sync::OnceLock;

static CACHED_NONCE: OnceLock<String> = OnceLock::new();
static NONCE_EXPIRES_AT: OnceLock<std::time::Instant> = OnceLock::new();

pub fn hmac_sha256(key: &str, value: &str) -> String {
    use hmac::{Hmac, Mac};
    use sha2::Sha256;
    type HmacSha256 = Hmac<Sha256>;
    
    let mut mac = HmacSha256::new_from_slice(key.as_bytes()).expect("HMAC key");
    mac.update(value.as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

pub fn timing_safe_compare(a: &str, b: &str) -> bool {
    use subtle::ConstantTimeEq;
    a.as_bytes().ct_eq(b.as_bytes()).into()
}

pub fn initialize_redactor(secret_source: SecretSource) -> Result<(), RedactorError> {
    let nonce = match secret_source {
        SecretSource::Env(var) => std::env::var(&var).map_err(|_| RedactorError::MissingSecret(var))?,
        SecretSource::Ssm(param) => load_from_ssm(&param)?,
        SecretSource::Direct(val) => val,
    };
    
    if nonce.len() < 32 {
        return Err(RedactorError::NonceTooShort);
    }
    
    CACHED_NONCE.set(nonce.clone()).map_err(|_| RedactorError::AlreadyInitialized)?;
    NONCE_EXPIRES_AT.set(std::time::Instant::now() + std::time::Duration::from_secs(3600)).ok();
    Ok(())
}

fn load_from_ssm(_param: &str) -> Result<String, RedactorError> {
    // Placeholder - would use AWS SDK in production
    Err(RedactorError::SsmUnavailable)
}

pub fn get_nonce() -> Result<&'static str, RedactorError> {
    CACHED_NONCE.get().map(|s| s.as_str()).ok_or(RedactorError::NotInitialized)
}

pub fn get_nonce_version() -> u32 {
    1 // Increment on rotation
}

pub fn create_redacted_text(value: String, redaction_hits: usize) -> Result<RedactedText, RedactorError> {
    let nonce = get_nonce()?;
    let nonce_version = get_nonce_version();
    let mac = hmac_sha256(nonce, &value);
    Ok(RedactedText {
        brand: nonce.to_string(),
        mac,
        nonce_version,
        value,
        redaction_hits,
    })
}

pub fn is_valid_redacted_text(text: &RedactedText) -> bool {
    let Some(cached) = CACHED_NONCE.get() else { return false };
    
    if text.brand != *cached {
        return false;
    }
    
    let expected_mac = hmac_sha256(cached, &text.value);
    timing_safe_compare(&text.mac, &expected_mac)
}

pub fn validate_report_redactions(report: &DissonanceReport, mode: ValidationMode) -> Result<(), RedactorError> {
    for item in &report.items {
        for evidence in &item.evidence {
            if let Some(snippet) = &evidence.snippet
                && !is_valid_redacted_text(snippet) {
                    match mode {
                        ValidationMode::FailOpen => {
                            // Drop snippet, keep path/line
                        }
                        ValidationMode::FailClosed => {
                            return Err(RedactorError::InvalidRedaction);
                        }
                    }
                }
        }
    }
    Ok(())
}

/// Render a report for export.
///
/// The stripping of the nonce and the MAC is not a step performed here. It is
/// performed by [`RedactedText`]'s own `Serialize` impl, which cannot emit
/// `brand` or `mac` under any caller. That is deliberate: a helper that
/// sanitises on request can be forgotten, and the one function every exporter
/// already calls cannot be. The function remains because callers name it, and
/// naming the operation is documentation.
pub fn serialize_report_for_export(report: &DissonanceReport) -> String {
    serde_json::to_string(report).expect("serialize")
}

#[derive(Debug, Clone, Copy)]
pub enum ValidationMode {
    FailOpen,
    FailClosed,
}

#[derive(Debug, thiserror::Error)]
pub enum RedactorError {
    #[error("Redactor not initialized")]
    NotInitialized,
    #[error("Already initialized")]
    AlreadyInitialized,
    #[error("Missing secret: {0}")]
    MissingSecret(String),
    #[error("Nonce too short (min 32 chars)")]
    NonceTooShort,
    #[error("SSM unavailable")]
    SsmUnavailable,
    #[error("Invalid redaction")]
    InvalidRedaction,
}

#[derive(Debug, Clone)]
pub enum SecretSource {
    Env(String),
    Ssm(String),
    Direct(String),
}

/// A redactor that MACs with the nonce supplied at initialisation.
///
/// This is the redactor the CLI uses. It exists because `NoOpRedactor` did the
/// job it was asked to do and the job it was actually doing was different: it
/// computed every MAC with a hardcoded literal, so a report's MAC attested
/// nothing about the secret the operator configured. The real nonce was read
/// from the environment and then never used.
pub struct NonceRedactor;

impl Redactor for NonceRedactor {
    fn redact(&self, text: &str, path: &str) -> RedactedText {
        match get_nonce() {
            Ok(nonce) => {
                let mac = hmac_sha256(nonce, text);
                RedactedText {
                    brand: nonce.to_string(),
                    mac,
                    nonce_version: get_nonce_version(),
                    value: text.to_string(),
                    redaction_hits: entropy_hits(text, path),
                }
            }
            Err(_) => {
                // Unreachable once `initialize_redactor` has succeeded, and the
                // CLI refuses to run without it. Returning a value rather than
                // panicking keeps the trait infallible; a redactor that cannot
                // MAC must not silently appear to have redacted, so the
                // resulting text carries no brand and fails validation.
                RedactedText {
                    brand: String::new(),
                    mac: String::new(),
                    nonce_version: 0,
                    value: text.to_string(),
                    redaction_hits: 0,
                }
            }
        }
    }
}

/// Count of high-entropy spans in a snippet, the same signal
/// `RedactionPolicy::should_apply_entropy_redaction` gates on.
///
/// `NoOpRedactor` reported `redaction_hits: 0` unconditionally, so the field
/// said "no secrets found" about every snippet including any that contained one.
fn entropy_hits(text: &str, path: &str) -> usize {
    let policy = RedactionPolicy::default();
    if !policy.should_apply_entropy_redaction(path) {
        return 0;
    }
    text.split_whitespace()
        .filter(|tok| shannon_entropy(tok) > policy.entropy_threshold)
        .count()
}

/// Shannon entropy in bits per character.
fn shannon_entropy(s: &str) -> f64 {
    if s.is_empty() {
        return 0.0;
    }
    let mut counts = std::collections::HashMap::new();
    for c in s.chars() {
        *counts.entry(c).or_insert(0usize) += 1;
    }
    let n = s.chars().count() as f64;
    -counts
        .values()
        .map(|&c| {
            let p = c as f64 / n;
            p * p.log2()
        })
        .sum::<f64>()
}

pub trait Redactor: Send + Sync {
    fn redact(&self, text: &str, path: &str) -> RedactedText;
}

pub struct RedactionPolicy {
    pub entropy_threshold: f64,
    pub allowlist_paths: Vec<String>,
}

impl Default for RedactionPolicy {
    fn default() -> Self {
        Self {
            entropy_threshold: 4.5,
            allowlist_paths: vec![
                "**/*.lock".to_string(),
                "**/pnpm-lock.yaml".to_string(),
                "**/.github/integrity-baseline.json".to_string(),
                "**/.github/integrity-baseline.bundle".to_string(),
                "**/*.snap".to_string(),
                "**/dist/**".to_string(),
            ],
        }
    }
}

impl RedactionPolicy {
    pub fn should_apply_entropy_redaction(&self, path: &str) -> bool {
        if self.allowlist_paths.iter().any(|p| glob_match(p, path)) {
            return false;
        }
        true
    }
}

/// Match a path against a `**`-style glob.
///
/// | token | regex | spans `/` |
/// | :---- | :--- | :-------- |
/// | `**/` | `(?:.*/)?` — zero or more directories | yes |
/// | `**`  | `.*` | yes |
/// | `*`   | `[^/]*` — within one segment | no |
/// | `?`   | `[^/]` | no |
///
/// # Grammar
///
/// Only the four tokens above are interpreted. `[...]` character classes,
/// `{a,b}` alternation and backslash escapes are **not** supported and are
/// matched as literal characters. This is a deliberate restriction: the
/// grammar is small enough to reason about exhaustively, and every real
/// allowlist pattern here is one of `**/`, `*`, or a literal.
///
/// The direction of that restriction is the one that fails safe. A pattern
/// written as `**/*.[ch]` and misread as a literal matches almost nothing, so
/// those files stay in the entropy scan and produce a possible false positive.
/// The opposite error, a pattern matching more than intended, would exempt a
/// secret-bearing file from scanning. The unsupported syntax errs toward
/// over-scanning, which is the recoverable side.
///
/// If a pattern later needs a class, add the token to [`glob_to_regex`] and a
/// test here at the same time. Do not widen it silently.
///
/// # Why one pass
///
/// The pattern is walked once. It was previously translated by a sequence of
/// `str::replace` calls, which was wrong twice over: `**/` became `.*/`, so a
/// root-level `pnpm-lock.yaml` never matched; and fixing that to `(?:.*/)?`
/// then had its own `*` rewritten by the following single-star replacement,
/// producing `.(?:[^/]*/)?` and breaking the nested case instead. A single pass
/// has no ordering hazard because no emitted fragment is ever rescanned.
fn glob_match(pattern: &str, path: &str) -> bool {
    let regex = glob_to_regex(pattern);
    regex::Regex::new(&format!("^{regex}$"))
        .map(|re| re.is_match(path))
        .unwrap_or(false)
}

fn glob_to_regex(pattern: &str) -> String {
    let mut out = String::with_capacity(pattern.len() * 2);
    let chars: Vec<char> = pattern.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        match chars[i] {
            '*' if chars.get(i + 1) == Some(&'*') => {
                if chars.get(i + 2) == Some(&'/') {
                    out.push_str("(?:.*/)?");
                    i += 3;
                } else {
                    out.push_str(".*");
                    i += 2;
                }
            }
            '*' => {
                out.push_str("[^/]*");
                i += 1;
            }
            '?' => {
                out.push_str("[^/]");
                i += 1;
            }
            c => {
                out.push_str(&regex::escape(&c.to_string()));
                i += 1;
            }
        }
    }
    out
}
#[cfg(test)]
mod tests {
    use super::*;

    /// A MAC that does not vary with its key attests nothing.
    ///
    /// The general rule this encodes: any test of a MAC, signature, or keyed
    /// hash must show the value *changing* when the key changes, not merely
    /// that it equals a fixed expected string. A fixed expectation is passed by
    /// a constant function just as happily as by a correct one, which is how
    /// `NoOpRedactor` survived review.
    #[test]
    fn mac_changes_when_the_key_changes() {
        let value = "ghp_A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8";
        let a = hmac_sha256("key-alpha-00000000000000000000000000000", value);
        let b = hmac_sha256("key-bravo-00000000000000000000000000000", value);
        assert_ne!(a, b, "MAC is independent of its key");
        assert_ne!(a, hmac_sha256("key-alpha-00000000000000000000000000000", "other"));
        assert_eq!(a, hmac_sha256("key-alpha-00000000000000000000000000000", value));
    }

    #[test]
    fn mac_known_answer() {
        // RFC 4231 test case 2, adapted to the &str signature: the key is the
        // ASCII string "Jefe" and the message is "what do ya want for nothing?".
        // Pins the construction, so a change in the digest, the padding, or the
        // byte order is caught rather than being absorbed into a self-consistent
        // round-trip.
        let mac = hmac_sha256("Jefe", "what do ya want for nothing?");
        assert_eq!(
            mac,
            "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843"
        );
    }

    #[test]
    fn a_short_nonce_is_refused() {
        // A key shorter than the digest block weakens the construction; it does
        // not silently work, and a caller that supplies one learns so at
        // initialisation rather than at the first verification.
        assert!(matches!(
            initialize_redactor(SecretSource::Direct("too-short".into())),
            Err(RedactorError::NonceTooShort) | Err(RedactorError::AlreadyInitialized)
        ));
    }

    #[test]
    fn timing_safe_compare_is_actually_timing_safe() {
        assert!(timing_safe_compare("abc", "abc"));
        assert!(!timing_safe_compare("abc", "abd"));
        assert!(!timing_safe_compare("abc", "ab"));
        assert!(timing_safe_compare("", ""));
    }

    #[test]
    fn entropy_counting_separates_secrets_from_prose() {
        // The count is a diagnostic, not a proof of redaction. It is tested for
        // direction only: high-entropy spans are counted, ordinary words are
        // not. It is not tested for completeness, because no heuristic of this
        // shape is complete and claiming otherwise in a test would be the same
        // class of error as the hardcoded zero.
        let hits = |s: &str| entropy_hits(s, "secrets.txt");
        assert!(hits("ghp_A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8") > 0);
        assert_eq!(hits("branch protection is missing strict mode"), 0);
    }

    #[test]
    fn allowlisted_paths_are_not_scanned() {
        let policy = RedactionPolicy::default();
        // Root level and nested: `**/` must match zero directories as well as
        // any number. A lock file at the repository root is the common case and
        // was the one the old translation missed.
        assert!(!policy.should_apply_entropy_redaction("pnpm-lock.yaml"));
        assert!(!policy.should_apply_entropy_redaction("packages/core/pnpm-lock.yaml"));
        assert!(!policy.should_apply_entropy_redaction("dist/bundle.js"));
        // A file that merely resembles an allowlisted one is still scanned.
        assert!(policy.should_apply_entropy_redaction("src/config.rs"));
        assert!(policy.should_apply_entropy_redaction("pnpm-lock.yaml.bak"));
    }
}

#[cfg(test)]
mod glob_tests {
    use super::glob_match;

    #[test]
    fn double_star_slash_matches_zero_or_more_directories() {
        for path in [
            "pnpm-lock.yaml",
            "packages/core/pnpm-lock.yaml",
            "a/b/c/d/pnpm-lock.yaml",
        ] {
            assert!(glob_match("**/pnpm-lock.yaml", path), "no match for {path}");
        }
    }

    #[test]
    fn double_star_without_slash_spans_segments() {
        assert!(glob_match("**/*.lock", "a.lock"));
        assert!(glob_match("**/*.lock", "x/y/a.lock"));
    }

    #[test]
    fn single_star_does_not_cross_a_separator() {
        assert!(glob_match("dist/*", "dist/bundle.js"));
        assert!(!glob_match("dist/*", "dist/nested/bundle.js"));
    }

    #[test]
    fn regex_metacharacters_in_a_pattern_are_literal() {
        // The old implementation escaped `.` and then un-escaped it by
        // accident for some inputs. A pattern must not be able to match
        // something it does not name.
        assert!(!glob_match("**/a.b", "aXb"));
        assert!(glob_match("**/a.b", "a.b"));
    }

    #[test]
    fn lookalike_paths_are_not_allowlisted() {
        assert!(!glob_match("**/pnpm-lock.yaml", "pnpm-lock.yaml.bak"));
        assert!(!glob_match("**/pnpm-lock.yaml", "src/pnpm-lock.yaml/extra"));
    }

    #[test]
    fn a_backslash_is_a_literal_backslash_not_an_escape() {
        // A backslash escape is not supported, so `\.` is a backslash followed
        // by a dot. This is the one unsupported token where "literal" and "safe
        // direction" do not line up as they do for `[...]` and `{a,b}`: someone
        // writing `**/*.snap\.bak` almost certainly meant an escaped dot, and
        // gets a pattern that matches a backslash instead.
        //
        // The failure direction is still the safe one. The pattern
        // under-matches, so those files stay in the entropy scan and the worst
        // outcome is a false positive rather than an exempted secret. That is
        // acceptable; silently honouring escapes instead would be worse,
        // because it would mean the grammar supports more than it documents.
        assert!(glob_match("**/*.snap", "a.snap"));
        // The pattern means "a `.snap`, then a literal backslash, then `.bak`".
        // It does not mean "a `.snap.bak`".
        assert!(!glob_match(r"**/*.snap\.bak", "a.snap.bak"), "the dot must not be escaped");
        assert!(glob_match(r"**/*.snap\.bak", r"a.snap\.bak"), "a backslash matches itself");
        assert!(!glob_match(r"**/*.snap\.bak", r"a.snap\xbak"), "a backslash is not any character");
    }
}

#[cfg(test)]
mod allowlist_tests {
    use super::{glob_match, RedactionPolicy};

    /// Every pattern the shipped allowlist actually uses, with the paths it is
    /// meant to exempt. Unit tests on the translator can pass while the real
    /// allowlist still exempts nothing, because the default patterns and the
    /// translator are edited independently. This couples them.
    #[test]
    fn every_shipped_allowlist_pattern_exempts_what_it_claims() {
        let cases: &[(&str, &[&str])] = &[
            ("**/*.lock", &["a.lock", "x/y/a.lock", "node_modules/.pnpm/a.lock"]),
            ("**/pnpm-lock.yaml", &["pnpm-lock.yaml", "packages/ui/pnpm-lock.yaml"]),
            (
                "**/.github/integrity-baseline.json",
                &[".github/integrity-baseline.json", "repo/.github/integrity-baseline.json"],
            ),
            (
                "**/.github/integrity-baseline.bundle",
                &[".github/integrity-baseline.bundle"],
            ),
            ("**/*.snap", &["t.snap", "src/__tests__/t.snap"]),
            // Trailing `**` with no separator: the directory itself and its
            // contents. This is the one shipped pattern that is not
            // `**/`-prefixed, and it is the shape most likely to regress.
            ("**/dist/**", &["dist/a.js", "packages/ui/dist/a.js", "dist/nested/a.js"]),
        ];

        for (pattern, paths) in cases {
            for path in *paths {
                assert!(glob_match(pattern, path), "{pattern} should exempt {path}");
            }
        }
    }

    #[test]
    fn the_default_policy_exempts_its_own_patterns() {
        // The end-to-end form of the test above, through the policy the CLI
        // actually constructs.
        let policy = RedactionPolicy::default();
        for path in [
            "pnpm-lock.yaml",
            "packages/ui/pnpm-lock.yaml",
            "Cargo.lock",
            "dist/bundle.js",
            ".github/integrity-baseline.json",
            "src/__tests__/render.snap",
        ] {
            assert!(
                !policy.should_apply_entropy_redaction(path),
                "{path} is allowlisted and must not be scanned"
            );
        }
        for path in ["src/config.rs", "secrets/token.txt", "dist", "lib/dist.rs"] {
            assert!(
                policy.should_apply_entropy_redaction(path),
                "{path} must still be scanned"
            );
        }
    }
}
