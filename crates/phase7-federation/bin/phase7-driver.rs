//! Producer-only CLI. It seals an observation; it never judges one.

use clap::Parser;
use phase7_federation::{ExternalObservationProducer, FederationObservation, PackageProducer};
use std::path::PathBuf;

#[derive(Parser)]
#[command(
    name = "phase7-driver",
    version = "0.1.0",
    about = "Seal a Phase 7 federation observation; this binary deliberately cannot judge"
)]
struct Cli {
    /// Path to a federation observation JSON file.
    #[arg(short, long)]
    observation: PathBuf,

    /// Producer identity recorded in evidence provenance.
    #[arg(long, default_value = "chain")]
    producer_id: String,

    /// Host class recorded in evidence provenance.
    #[arg(long, default_value = "host-class-test")]
    host_class: String,

    /// Mark the producer independent (requires a signature).
    #[arg(long)]
    independent: bool,

    /// Detached signature digest for an independent producer.
    #[arg(long)]
    signature: Option<String>,

    /// Optional output path; stdout is used when absent.
    #[arg(short, long)]
    output: Option<PathBuf>,
}

fn main() {
    let cli = Cli::parse();
    let text = match std::fs::read_to_string(&cli.observation) {
        Ok(text) => text,
        Err(error) => {
            eprintln!("cannot read observation {}: {}", cli.observation.display(), error);
            std::process::exit(2);
        }
    };
    let observation = match serde_json::from_str::<FederationObservation>(&text) {
        Ok(observation) => observation,
        Err(error) => {
            eprintln!("cannot parse observation: {}", error);
            std::process::exit(2);
        }
    };
    let producer = ExternalObservationProducer {
        producer_id: cli.producer_id,
        host_class: cli.host_class,
        independent: cli.independent,
        signature: cli.signature,
    };
    let package = match producer.produce(observation) {
        Ok(package) => package,
        Err(error) => {
            eprintln!("producer refused to seal: {}", error);
            std::process::exit(1);
        }
    };
    let rendered = serde_json::to_string_pretty(&package).expect("package is serializable");
    match cli.output {
        Some(path) => {
            if let Err(error) = std::fs::write(&path, rendered) {
                eprintln!("cannot write {}: {}", path.display(), error);
                std::process::exit(2);
            }
        }
        None => println!("{}", rendered),
    }
    eprintln!("sealed package; no verdict was computed by this binary");
}
