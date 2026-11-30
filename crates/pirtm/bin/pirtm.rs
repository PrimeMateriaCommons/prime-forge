use std::fs;
use std::path::PathBuf;
use clap::{Parser, Subcommand};
use pirtm::crmf::seal_hex;
use pirtm::envelope::PirtmEnvelope;
use pirtm::latex::LatexParser;
use pirtm::registry::PrimeRegistry;

#[derive(Parser)]
#[command(name = "pirtm", version = "0.1.0", about = "PIRTM LaTeX Mathematical Frontend")]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Parse a .tex file and emit a CRMF envelope
    Check {
        file: PathBuf,
        #[arg(long, default_value_t = false)]
        json: bool,
    },
    /// Print the CRMF digest of a .tex file
    Digest { file: PathBuf },
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let cli = Cli::parse();

    match cli.command {
        Commands::Check { file, json } => {
            let content = fs::read_to_string(&file)?;
            let mut reg = PrimeRegistry::new();
            let expr = LatexParser::parse(&content, &mut reg)?;
            let envelope = PirtmEnvelope::new(&content, expr, reg);

            if json {
                println!("{}", envelope.to_json_pretty()?);
            } else {
                println!("[OK] Validated PIRTM LaTeX AST from {}", file.display());
                println!("CRMF Digest: {}", envelope.crmf_digest);
                println!("Registered Primes: {:?}", envelope.prime_registry.entries());
            }
        }
        Commands::Digest { file } => {
            let content = fs::read_to_string(&file)?;
            let mut reg = PrimeRegistry::new();
            let expr = LatexParser::parse(&content, &mut reg)?;
            let digest = seal_hex(&expr, &reg);
            println!("{}", digest);
        }
    }

    Ok(())
}
