//! Phase 6 producer adapter CLI. It assembles a package from an external
//! regeneration run's observations and seals it. It never judges the package.

use clap::Parser;
use phase6_audit::{ExternalObservationProducer, PackageProducer, RegenerationObservation};
use std::fs;
use std::path::PathBuf;

#[derive(Parser)]
#[command(name = "phase6-driver", version = "0.1.0", about = "Produce a Phase 6 package from observed evidence")]
struct Cli {
    /// JSON observations produced by an external regeneration run
    #[arg(short = 'i', long = "observation")]
    observation: PathBuf,

    /// Identity of the pipeline that produced the observations
    #[arg(long = "producer-id")]
    producer_id: String,

    /// Host class under which the observations were made
    #[arg(long = "host-class")]
    host_class: String,

    /// Mark the producer independent of the chain (a DDC or witness pipeline)
    #[arg(long = "independent", default_value = "false")]
    independent: bool,

    /// Second-party signature digest; required when --independent is set
    #[arg(long = "signature")]
    signature: Option<String>,

    /// Output package path; defaults to stdout
    #[arg(short = 'o', long = "output")]
    output: Option<PathBuf>,
}

fn main() {
    let cli = Cli::parse();
    let bytes = match fs::read(&cli.observation) {
        Ok(bytes) => bytes,
        Err(error) => {
            eprintln!("cannot read observation: {}", error);
            std::process::exit(2);
        }
    };
    let observation: RegenerationObservation = match serde_json::from_slice(&bytes) {
        Ok(observation) => observation,
        Err(error) => {
            eprintln!("cannot parse observation: {}", error);
            std::process::exit(2);
        }
    };

    let producer = ExternalObservationProducer {
        producer_id: cli.producer_id.clone(),
        host_class: cli.host_class.clone(),
        independent: cli.independent,
        signature: cli.signature.clone(),
    };
    let package = match producer.produce(observation) {
        Ok(package) => package,
        Err(error) => {
            eprintln!("producer refused to seal a package: {}", error);
            std::process::exit(2);
        }
    };

    let json = serde_json::to_string_pretty(&package).expect("package is serializable");
    match &cli.output {
        Some(path) => {
            if let Err(error) = fs::write(path, &json) {
                eprintln!("cannot write package: {}", error);
                std::process::exit(2);
            }
            eprintln!("package written to {}", path.display());
        }
        None => println!("{}", json),
    }
    eprintln!(
        "produced package {} under format {}; no verdict was computed",
        package.content_digest, package.format
    );
}
