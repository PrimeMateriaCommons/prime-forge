//! The Phase Mirror civic CLI.
//!
//! One shot. Reads one CNL line or one ClaimPacket from stdin, writes one
//! Verdict JSON object to stdout, exits with a code that names the refusal
//! class. There is no REPL, no interactive mode, no state carried between
//! invocations, and no way to keep the process alive awaiting more input.
//!
//! Why no REPL: a REPL is a chat surface with a persistence model. The
//! governance rules forbid a chat loop, and a multi-turn session is the
//! conversational state the frame already models explicitly and testably.
//! Multi-turn is a property of the caller looping over the binary, with the
//! frame serialised between calls, not a property of a long-lived process.
//!
//! A note on the exit codes, since they are the machine interface:
//!
//! | Code | Meaning |
//! |------|---------|
//! | 0 | named. A name was assigned. No authorisation was given. |
//! | 2 | lexical refusal: an unindexed token or a lexicon integrity failure |
//! | 3 | structural refusal: an L0 invariant or admissibility gate failed |
//! | 4 | arity, range, or schema refusal |
//! | 64 | usage error: bad flags or unreadable stdin |

use std::io::{Read, Write};
use std::process::ExitCode;

use clap::Parser;
use pm_core::{Diagnostic, DialogueFrame, Suggestion, Verdict, diagnostics::Code, lexicon::Lexicon, parser, run};

/// The published diagnostic codes, in wire form. Emitted by `--codes` so an
/// operator can read the closed set without reading the source.
const CODES: &[(Code, &str)] = &[
    (
        Code::L0_01_Gate1_ResonanceTension,
        "Resonance Tension R_sc is below 1.0",
    ),
    (
        Code::L0_02_Gate2_ContractionBound,
        "Contraction Bound c is at or above 1 - epsilon_ag",
    ),
    (
        Code::L0_03_ContractionStrictlyPositive,
        "Contraction Bound c is not strictly positive",
    ),
    (Code::L0_04_ResonanceSymmetry, "A resonance component is non-positive"),
    (Code::L0_05_MaxDepthExceeded, "Nesting depth exceeds the budget"),
    (Code::L0_06_Reserved, "Reserved. Not reachable."),
    (Code::L0_07_PrimeZeroForbidden, "Prime index zero, or a non-prime index"),
    (Code::L0_08_PrimeOneForbidden, "Ap(1), the strictly expansive prime"),
    (
        Code::L0_09_NestedSuccessorForbidden,
        "Nested successors without a stratum boundary",
    ),
    (Code::L0_10_Reserved, "Reserved. Not reachable."),
    (
        Code::L0_11_SuccessorPredicate,
        "Operator atoms out of prime-index order",
    ),
    (
        Code::L0_12_MultiplicityConservation,
        "Multiplicity Functor conservation violated",
    ),
    (
        Code::PM_1_UnindexedToken,
        "Token absent from the closed lexical anchor table",
    ),
    (Code::PM_2_UnknownVerb, "Line does not open with a governing verb"),
    (Code::PM_3_MissingArgument, "A required argument is absent"),
    (
        Code::PM_4_UnexpectedArgument,
        "An argument the operator does not accept is present",
    ),
    (Code::PM_5_ParameterOutOfRange, "A bounded parameter is out of range"),
    (
        Code::PM_6_NonIntegerLiteral,
        "A literal is not an integer in the accepted range",
    ),
    (
        Code::PM_7_UnknownRetractionTarget,
        "A retraction names a stratum that is not in the frame",
    ),
    (Code::PM_8_UnresolvableAnaphor, "An anaphor has no live antecedent"),
    (
        Code::PM_9_SchemaViolation,
        "The packet does not validate against the published schema",
    ),
    (
        Code::PM_10_LexiconIntegrity,
        "The lexical anchor table failed its own hash check",
    ),
    (
        Code::PM_11_ArithmeticOverflow,
        "Exact arithmetic overflowed. The gate does not pass.",
    ),
    (Code::PM_12_InputTooLong, "Input exceeds the declared bound"),
    (Code::PM_13_EmptyInput, "Input is empty after normalisation"),
    (
        Code::PM_14_UnterminatedLiteral,
        "A double-quoted entity name was never closed",
    ),
];

#[derive(Parser, Debug)]
#[command(
    name = "pm",
    version,
    about = "Phase Mirror civic transducer. One shot. CNL line or ClaimPacket in, Verdict JSON out.",
    long_about = "Reads exactly one CNL line or one ClaimPacket from stdin and writes one Verdict \
JSON object to stdout. A name is not an authorisation. There is no REPL and no execution path."
)]
struct Args {
    /// Treat stdin as a ClaimPacket JSON document rather than a CNL line.
    #[arg(long, default_value_t = false)]
    packet: bool,

    /// Serialise a prior DialogueFrame as JSON so a multi-turn session can span
    /// invocations. The caller owns the frame; the CLI never persists one.
    #[arg(long)]
    frame_in: Option<String>,

    /// Print the closed diagnostic code set and exit.
    #[arg(long, default_value_t = false)]
    codes: bool,

    /// Print the published exit codes and exit.
    #[arg(long, default_value_t = false)]
    exits: bool,

    /// Print the operational invariants this binary holds by construction.
    #[arg(long, default_value_t = false)]
    invariants: bool,

    /// Pretty-print the verdict JSON. Off by default so stdout is a single
    /// line and safe to pipe into a line-oriented consumer.
    #[arg(long, default_value_t = false)]
    pretty: bool,

    /// Emit `--codes`, `--exits`, and `--invariants` as JSON instead of prose.
    ///
    /// Those three are the published surface a hook, a CI job, or an agent
    /// reads, and they were formatted for a human. A consumer that has to
    /// scrape `println!` output is coupled to wording, which is the ADR-007
    /// failure at a smaller scale: a document promising a shape the code does
    /// not have. The verdict is already JSON; this makes the *descriptions* of
    /// the surface machine-readable too.
    ///
    /// The JSON is the same content, not a projection of it. A field named
    /// `codes` contains every published code, not a subset.
    #[arg(long, default_value_t = false)]
    json: bool,
}

const USAGE_EXIT: u8 = 64;

/// The published exit codes, as data. One definition, rendered either way.
///
/// Previously the table lived only inside the `println!` calls below, so the
/// human text and any machine-readable form would have been two declarations
/// that could disagree. `exit_codes` in `pm-core` is the same table; this is the
/// CLI's copy of it, kept here so `--exits` and `--exits --json` cannot drift
/// from each other.
const EXIT_TABLE: &[(&str, &str)] = &[
    ("0", "named. A name was assigned. No authorisation was given."),
    ("2", "lexical refusal. Unindexed token or lexicon integrity failure."),
    ("3", "structural refusal. An L0 invariant or admissibility gate failed."),
    ("4", "arity, range, or schema refusal."),
    ("64", "usage error. Bad flags or unreadable stdin."),
];

/// The published limits, as data. Same reasoning as `EXIT_TABLE`.
const LIMIT_TABLE: &[(&str, &str, &str)] = &[
    (
        "word_depth",
        "the depth at which an exact figure can still be built over i128. Past \
         it a word is refused L0_05, not refused as an arithmetic accident.",
        "artifacts/cnl_lexicon_v0.txt",
    ),
    (
        "cnl_depth",
        "measured: `deploy` takes at most two target sectors, and the deepest \
         line the grammar admits reaches depth 5. A caller cannot approach the \
         word budget from CNL. The budget is the backstop for callers that \
         build words directly.",
        "artifacts/cnl_lexicon_v0.txt",
    ),
];

/// The operational invariants this binary holds by construction, as data.
const INVARIANT_TABLE: &[(&str, &str)] = &[
    ("halt_silicon == false", "for every reachable verdict"),
    ("is_receipt == false", "for every reachable verdict"),
    ("unknown join == false", "an unindexed token is refused, never hashed"),
    (
        "execution gate == closed",
        "ExecutionGate::sealed() is the only constructor",
    ),
    ("no float on the decision path", "every gate quantity is exact"),
];

/// Print a `--json` document, or return false if it cannot be serialised.
///
/// Rendering is fallible and a silent fallback to prose would be worse than an
/// error: a consumer asking for JSON and receiving a formatted table would
/// parse prose as data. So this returns `false` and the caller exits USAGE.
fn emit_json(value: &serde_json::Value, pretty: bool) -> bool {
    let rendered = if pretty {
        serde_json::to_string_pretty(value)
    } else {
        serde_json::to_string(value)
    };
    match rendered {
        Ok(s) => {
            println!("{}", s);
            true
        }
        Err(e) => {
            eprintln!("pm: cannot serialise the requested surface: {}", e);
            false
        }
    }
}

/// Build a refusal verdict. Both refusal constants are false here, and there is
/// no other constructor, so a stopped verdict cannot claim a halt or a receipt.
fn stopped(diagnostics: Vec<Diagnostic>, suggestions: Vec<Suggestion>) -> Verdict {
    Verdict::Stopped {
        diagnostics,
        suggestions,
        halt_silicon: false,
        is_receipt: false,
    }
}

fn main() -> ExitCode {
    let args = Args::parse();

    if args.codes {
        return if args.json {
            let doc = serde_json::json!({
                "count": CODES.len(),
                "codes": CODES
                    .iter()
                    .map(|(code, meaning)| serde_json::json!({
                        "code": code.as_str(),
                        "meaning": meaning,
                    }))
                    .collect::<Vec<_>>(),
            });
            if emit_json(&doc, args.pretty) {
                ExitCode::SUCCESS
            } else {
                ExitCode::from(USAGE_EXIT)
            }
        } else {
            for (code, meaning) in CODES {
                println!("{:<32} {}", code.as_str(), meaning);
            }
            ExitCode::SUCCESS
        };
    }

    if args.exits {
        return if args.json {
            let doc = serde_json::json!({
                "codes": EXIT_TABLE
                    .iter()
                    .map(|(code, meaning)| serde_json::json!({ "code": code, "meaning": meaning }))
                    .collect::<Vec<_>>(),
            });
            if emit_json(&doc, args.pretty) {
                ExitCode::SUCCESS
            } else {
                ExitCode::from(USAGE_EXIT)
            }
        } else {
            for (code, meaning) in EXIT_TABLE {
                println!("{:<4} {}", code, meaning);
            }
            ExitCode::SUCCESS
        };
    }

    if args.invariants {
        // Published limits, so a caller can find them before hitting them rather
        // than only in a refusal. The depth budget is a property of the
        // arithmetic, not a policy choice: it is the depth at which this binary
        // can still return an exact figure. The lexicon's arity is a separate,
        // lower limit, and the two are documented together in the lexicon
        // header.
        let word_depth = pm_core::moc::MAX_DEPTH_LIMIT;
        let cnl_depth = pm_core::parser::CNL_MAX_DEPTH;

        return if args.json {
            let doc = serde_json::json!({
                "invariants": INVARIANT_TABLE
                    .iter()
                    .map(|(claim, basis)| serde_json::json!({ "claim": claim, "basis": basis }))
                    .collect::<Vec<_>>(),
                "limits": {
                    "word_depth": {
                        "max": word_depth,
                        "anchors_at_max": word_depth.saturating_sub(1),
                        "basis": LIMIT_TABLE[0].1,
                        "documented_in": LIMIT_TABLE[0].2,
                    },
                    "cnl_depth": {
                        "max": cnl_depth,
                        "basis": LIMIT_TABLE[1].1,
                        "documented_in": LIMIT_TABLE[1].2,
                    },
                },
            });
            if emit_json(&doc, args.pretty) {
                ExitCode::SUCCESS
            } else {
                ExitCode::from(USAGE_EXIT)
            }
        } else {
            for (claim, basis) in INVARIANT_TABLE {
                println!("{:<32} {}", claim, basis);
            }
            println!();
            println!("published limits, so they can be found before they are hit:");
            println!(
                "  word depth <= {}\n    {} anchors. A Named verdict owes an exact figure, and this is the\n    \
                 depth at which one can still be built over i128. Past it a word is\n    refused L0_05, not \
                 refused as an arithmetic accident.",
                word_depth,
                word_depth.saturating_sub(1)
            );
            println!(
                "  cnl depth <= {}\n    measured: `deploy` takes at most two target sectors, and the deepest\n    \
                 line the grammar admits reaches depth 5. A caller cannot approach the word\n    \
                 budget from CNL. The budget is the backstop for callers that build words\n    \
                 directly. See\n    artifacts/cnl_lexicon_v0.txt for how the two relate.",
                cnl_depth
            );
            ExitCode::SUCCESS
        };
    }
    let mut input = String::new();
    if let Err(e) = std::io::stdin().read_to_string(&mut input) {
        eprintln!("pm: cannot read stdin: {}", e);
        return ExitCode::from(USAGE_EXIT);
    }
    let input = input.trim().to_string();

    let mut frame = match args.frame_in.as_deref() {
        Some(s) => match serde_json::from_str::<DialogueFrame>(s) {
            Ok(f) => f,
            Err(e) => {
                eprintln!("pm: --frame-in is not a serialised DialogueFrame: {}", e);
                return ExitCode::from(USAGE_EXIT);
            }
        },
        None => DialogueFrame::new(),
    };

    // Two input modes, selected explicitly. There is no sniffing: a caller that
    // means a packet says `--packet`, so a JSON document piped to the CNL path
    // produces a lexical refusal naming its first unindexed token rather than a
    // silently different parse.
    let verdict = if args.packet {
        match pm_core::packet::parse_untrusted(&input) {
            Ok(p) => run(&p, &mut frame),
            Err(d) => stopped(vec![d], Vec::new()),
        }
    } else {
        match parser::compile(&input, Some(&frame), Lexicon::embedded()) {
            Ok(c) => run(&c.packet, &mut frame),
            Err(d) => {
                // Suggestions are computed from the structured subject the
                // diagnostic carries, never by re-reading the message text.
                let mut suggestions = Vec::new();
                for diag in &d.0 {
                    if diag.code == Code::PM_1_UnindexedToken.as_str()
                        && let Some(subject) = &diag.subject
                    {
                        suggestions.extend(pm_core::suggest::suggest(Lexicon::embedded(), subject, None, None));
                    }
                }
                stopped(d.0, suggestions)
            }
        }
    };

    // A frame is emitted only when the caller supplied one, so the default
    // single-shot invocation produces exactly one line of output.
    let mut stdout = std::io::stdout().lock();
    let rendered = if args.pretty {
        serde_json::to_string_pretty(&verdict)
    } else {
        serde_json::to_string(&verdict)
    };
    match rendered {
        Ok(s) => {
            let _ = writeln!(stdout, "{}", s);
            if args.frame_in.is_some() {
                match serde_json::to_string(&frame) {
                    Ok(f) => {
                        let _ = writeln!(stdout, "{}", f);
                    }
                    Err(e) => {
                        eprintln!("pm: cannot serialise the frame: {}", e);
                        return ExitCode::from(USAGE_EXIT);
                    }
                }
            }
            let _ = stdout.flush();
        }
        Err(e) => {
            eprintln!("pm: cannot serialise the verdict: {}", e);
            return ExitCode::from(USAGE_EXIT);
        }
    }

    ExitCode::from(verdict.exit_code() as u8)
}
