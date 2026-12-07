//! .av JSON Schema Validator
//! 
//! Validates `.av` transport records against the JSON schema independently
//! of the prime_av_parser::parse round-trip. This catches parser bugs that
//! accept schema-invalid files.

use prime_av_parser::av_schema::{av_to_json, load_schema, validate_av_file};
use std::path::PathBuf;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 2 {
        eprintln!("usage: av-schema-validate <file.av> [<file2.av> ...]");
        std::process::exit(2);
    }
    
    let schema = load_schema()?;
    let mut failed = 0;
    
    for arg in &args[1..] {
        let path = PathBuf::from(arg);
        match validate_av_file(&path, &schema) {
            Ok(_) => println!("✓ {}", path.display()),
            Err(e) => {
                eprintln!("✗ {}: {}", path.display(), e);
                failed += 1;
            }
        }
    }
    
    if failed > 0 {
        std::process::exit(1);
    }
    Ok(())
}
