//! Dual Representation CLI
//!
//! Shadow twin validation with divergence metrics for drift detection.
//!
//! Usage: dual-representation --input "operator word" [--threshold 0.01] [--blend 0.5] [--batch file.json]

use std::fs;
use std::process::ExitCode;
use std::sync::Arc;

use clap::Parser;
use dual_representation::{
    DualConfig, ShadowTwinEvaluator, InMemoryShadowTwinEngine,
};
use pm_core::moc::{Word, Ap};

const USAGE_EXIT: u8 = 64;

#[derive(Parser, Debug)]
#[command(
    name = "dual-representation",
    version,
    about = "Dual Representation Principle - Shadow Twin Validation",
    long_about = "Evaluates operator words through forward and inverted engines, computes divergence metrics, and runs drift gate."
)]
struct Args {
    /// Input operator word (e.g., "2 3" for Ap(2) compose Ap(3))
    #[arg(long)]
    input: Option<String>,
    
    /// Path to JSON file with batch of operator words (array of arrays of primes)
    #[arg(long)]
    batch: Option<String>,
    
    /// Divergence threshold (default: 0.01)
    #[arg(long, default_value_t = 0.01)]
    threshold: f64,
    
    /// Blend factor c in c*c(x) + (1-c)*d(x) (default: 0.5)
    #[arg(long, default_value_t = 0.5)]
    blend: f64,
    
    /// Pretty-print JSON output
    #[arg(long, default_value_t = false)]
    pretty: bool,
    
    /// Output file (default: stdout)
    #[arg(long)]
    output: Option<String>,
}

fn main() -> ExitCode {
    let args = Args::parse();
    
    let config = DualConfig {
        divergence_threshold: args.threshold,
        blend_factor: args.blend,
        max_depth: pm_core::moc::MAX_DEPTH_LIMIT,
        require_both_pass: true,
    };
    
    let engine = Arc::new(InMemoryShadowTwinEngine::new(config.clone()));
    let evaluator = ShadowTwinEvaluator::new(engine.clone());
    
    let rt = tokio::runtime::Runtime::new().expect("tokio runtime");
    
    let result = if let Some(batch_path) = args.batch {
        // Batch mode - parse as list of prime arrays
        let content = fs::read_to_string(batch_path).expect("read batch file");
        let words_data: Vec<Vec<u64>> = serde_json::from_str(&content).expect("parse batch JSON");
        
        let words: Vec<Word> = words_data.into_iter()
            .map(|primes| {
                let mut word = Ap(primes[0]);
                for prime in primes.iter().skip(1) {
                    word = word.compose(Ap(*prime));
                }
                word
            })
            .collect();
        
        let summary = rt.block_on(evaluator.evaluate_batch(&words));
        
        serde_json::to_value(summary).expect("serialize summary")
    } else if let Some(input) = args.input {
        // Single word mode
        let word = parse_word(&input).expect("parse operator word");
        
        let drift_result = rt.block_on(evaluator.evaluate_with_config(&word, &config));
        let blended = rt.block_on(evaluator.get_blended(&word));
        
        serde_json::json!({
            "drift_gate": drift_result,
            "blended_evaluation": blended,
        })
    } else {
        eprintln!("Error: either --input or --batch is required");
        return ExitCode::from(USAGE_EXIT);
    };
    
    let output = if args.pretty {
        serde_json::to_string_pretty(&result).expect("serialize")
    } else {
        serde_json::to_string(&result).expect("serialize")
    };
    
    if let Some(output_path) = args.output {
        fs::write(output_path, output).expect("write output");
    } else {
        println!("{}", output);
    }
    
    ExitCode::SUCCESS
}

fn parse_word(input: &str) -> Result<Word, anyhow::Error> {
    // Parse space-separated primes: "2 3 5" -> Ap(2) compose Ap(3) compose Ap(5)
    let primes: Result<Vec<u64>, _> = input.split_whitespace()
        .map(|s| s.parse::<u64>())
        .collect();
    
    let primes = primes?;
    
    if primes.is_empty() {
        return Err(anyhow::anyhow!("Empty word"));
    }
    
    let mut word = Ap(primes[0]);
    for prime in primes.iter().skip(1) {
        word = word.compose(Ap(*prime));
    }
    
    Ok(word)
}