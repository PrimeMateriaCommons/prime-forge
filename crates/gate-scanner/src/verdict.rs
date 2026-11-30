//! Verdict types for the Gate 3 Scanner.
//!
//! The scanner produces a verdict *separate* from LexLean's internal audit:
//! - LexLean internal: `observed == declared` → `ok` / `fail` (consistency only)
//! - Gate 3 Scanner: `declared ⊆ allowed` AND `observed ⊆ allowed` → `certified` / `gate3_partial` / `rejected` / `unknown_escalated`

use serde::{Deserialize, Serialize};

/// The Gate 3 Scanner verdict, independent of LexLean's internal `ok`/`fail`.
///
/// - `certified`: cone is empty or entirely within §4-allowed; no forbidden constants.
/// - `gate3_partial`: cone contains declared extensions (§4b) that are permitted but not PA-clean.
/// - `rejected`: cone contains §4-forbidden constants not declared as extensions.
/// - `unknown_escalated`: cone contains constants neither in §4 nor declared; surfaced for manifest review.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ScannerVerdict {
    Certified,
    Gate3Partial,
    Rejected,
    UnknownEscalated,
}

impl ScannerVerdict {
    pub fn as_str(&self) -> &'static str {
        match self {
            ScannerVerdict::Certified => "certified",
            ScannerVerdict::Gate3Partial => "gate3_partial",
            ScannerVerdict::Rejected => "rejected",
            ScannerVerdict::UnknownEscalated => "unknown_escalated",
        }
    }

    pub fn is_hard_failure(&self) -> bool {
        matches!(self, ScannerVerdict::Rejected)
    }

    pub fn is_escalation(&self) -> bool {
        matches!(self, ScannerVerdict::UnknownEscalated)
    }
}

/// The module's declared policy regime, read from the `.lex.tex` source.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PolicyRegime {
    /// Module asserts PA-encodable: no axioms allowed at all.
    NoAxioms,
    /// Module declares allowed axiom extensions via §4b.
    AllowAxioms,
    /// Module declares exact axiom set via §4b.
    ExactAxioms,
    /// No policy declaration found in source.
    Undeclared,
}

impl PolicyRegime {
    pub fn as_str(&self) -> &'static str {
        match self {
            PolicyRegime::NoAxioms => "noaxioms",
            PolicyRegime::AllowAxioms => "allowaxioms",
            PolicyRegime::ExactAxioms => "exactaxioms",
            PolicyRegime::Undeclared => "undeclared",
        }
    }
}

/// The classified status of a declared extension (§4b).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ExtensionClassification {
    /// Constant is necessary for the theorem (cannot be stated/proved without it).
    Necessary,
    /// Constant is inherited from glossary imports (candidate for tightening).
    Inherited,
    /// Constant is accidental (different theorem statement would not need it).
    Accidental,
    /// Extension is declared but not classified (weaker state).
    Unclassified,
}

/// LexLean's internal audit result (consistency: observed == declared).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LexLeanVerdict {
    Ok,
    Fail,
}

/// Complete scan result for a single module.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ScanResult {
    /// Fully qualified module name from the audit output.
    pub module: String,
    /// Theorem name within the module (if extractable).
    pub theorem: Option<String>,
    /// LexLean's internal consistency verdict.
    pub lexlean_verdict: LexLeanVerdict,
    /// The Gate 3 Scanner verdict (independent of LexLean).
    pub scanner_verdict: ScannerVerdict,
    /// Observed axiom cone from `#print axioms` stdout.
    pub observed_cone: Vec<String>,
    /// Declared extensions from §4b policy (empty if none declared).
    pub declared_extensions: Vec<String>,
    /// Forbidden constants found in the observed cone (subset of §4).
    pub forbidden_matches: Vec<String>,
    /// Declared extensions that are also §4-forbidden (over-broad declaration).
    pub over_broad_declarations: Vec<String>,
    /// Declared extensions that were not observed in the cone (over-declaration).
    pub over_declared: Vec<String>,
    /// Constants in the cone not in §4 and not declared (unknowns).
    pub unknown_constants: Vec<String>,
    /// Classification of each declared extension (necessary/inherited/accidental).
    pub extension_classifications: Vec<(String, ExtensionClassification)>,
    /// Human-readable witness describing the classification rationale.
    pub witness: String,
    /// Whether the declared extensions are minimal for the theorem.
    pub minimal_declaration: bool,
}

impl ScanResult {
    /// Produces a concise verdict line suitable for CLI output.
    pub fn verdict_line(&self) -> String {
        format!(
            "{} | {} | cone={} | declared={} | {}",
            self.module,
            self.scanner_verdict.as_str(),
            self.observed_cone.len(),
            self.declared_extensions.len(),
            self.witness
        )
    }
}

/// §4 Forbidden set configuration, loaded from the policy manifest.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ForbiddenSet {
    /// Constants that are always forbidden regardless of declaration.
    pub always_forbidden: Vec<String>,
    /// Pattern rules for forbidden constants (e.g., "*.native_decide.ax_*").
    pub pattern_rules: Vec<String>,
    /// Constants forbidden only under `\noaxioms` regime (allowed under §4b declaration).
    pub regime_forbidden: Vec<String>,
}

impl Default for ForbiddenSet {
    fn default() -> Self {
        Self {
            always_forbidden: vec![
                "sorryAx".to_string(),
            ],
            pattern_rules: vec![
                "*.native_decide.ax_*".to_string(),
            ],
            regime_forbidden: vec![
                "Classical.choice".to_string(),
                "propext".to_string(),
                "Quot.sound".to_string(),
            ],
        }
    }
}

/// §4b declared extension with its classification, loaded from the policy manifest.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DeclaredExtension {
    pub name: String,
    pub classification: ExtensionClassification,
}

/// Policy manifest for §4 and §4b, loaded from a TOML file.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PolicyManifest {
    pub forbidden: ForbiddenSet,
    /// Extensions allowed under §4b, with their classifications.
    pub declared_extensions: Vec<DeclaredExtension>,
}

impl Default for PolicyManifest {
    fn default() -> Self {
        Self {
            forbidden: ForbiddenSet::default(),
            declared_extensions: Vec::new(),
        }
    }
}
