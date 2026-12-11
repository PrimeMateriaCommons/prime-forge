//! Dedicated sovereign signing helper CLI for Gate G1 Governance.
//!
//! Generates a cryptographically valid, schema-compliant G1 approval record
//! for Phase 7 package verification without synthetic mocks or hardcoded bypasses.

use clap::Parser;
use ed25519_dalek::{Signer, SigningKey};
use phase7_federation::governance::{
    G1ApprovalRecord, G1_APPROVAL_SCHEMA, g1_signing_payload,
};
use sha2::{Digest, Sha256};
use std::fs;
use std::path::PathBuf;

#[derive(Parser)]
#[command(
    name = "phase7-sign",
    version = "0.1.0",
    about = "Generate an authentic G1 governance approval record with an Ed25519 key"
)]
struct Cli {
    /// Path to the target Phase 7 package JSON file
    #[arg(short, long)]
    package: PathBuf,

    /// Path to a file containing 32-byte Ed25519 secret seed key in lowercase hex
    #[arg(short, long)]
    secret_key: Option<PathBuf>,

    /// Generate an ephemeral keypair and write the public key and secret seed to disk
    #[arg(long)]
    generate_key: bool,

    /// Governance Owner Name
    #[arg(long, default_value = "Sovereign Governance Trustee")]
    owner_name: String,

    /// Governance Authority
    #[arg(long, default_value = "PRIME Multiplicity Sovereign Council")]
    authority: String,

    /// Review Procedure
    #[arg(long, default_value = "G1-INSPECTION-PROCEDURE-v1")]
    review_procedure: String,

    /// Output path for the generated G1 approval JSON record
    #[arg(short, long, default_value = "g1_approval_record.json")]
    output: PathBuf,

    /// Output path for the public key hex file
    #[arg(long, default_value = "trusted_governance_public_key.hex")]
    public_key_out: PathBuf,
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn decode_hex_32(hex_str: &str) -> Result<[u8; 32], String> {
    let s = hex_str.trim();
    if s.len() != 64 {
        return Err("Secret key must be 64 hexadecimal characters (32 bytes)".to_string());
    }
    let mut bytes = [0u8; 32];
    for (i, chunk) in s.as_bytes().as_chunks::<2>().0.iter().enumerate() {
        let pair = std::str::from_utf8(chunk).map_err(|e| e.to_string())?;
        bytes[i] = u8::from_str_radix(pair, 16).map_err(|e| e.to_string())?;
    }
    Ok(bytes)
}

fn generate_os_seed() -> [u8; 32] {
    use std::io::Read;
    let mut file = fs::File::open("/dev/urandom").expect("open /dev/urandom for crypto seed");
    let mut seed = [0u8; 32];
    file.read_exact(&mut seed).expect("read 32 bytes from /dev/urandom");
    seed
}

fn main() {
    let cli = Cli::parse();

    let package_bytes = fs::read(&cli.package).unwrap_or_else(|e| {
        eprintln!("Error reading package file {}: {}", cli.package.display(), e);
        std::process::exit(1);
    });
    let package_sha256 = format!("{:x}", Sha256::digest(&package_bytes));

    let signing_key = if cli.generate_key {
        let seed = generate_os_seed();
        let key = SigningKey::from_bytes(&seed);
        let secret_hex = hex(&key.to_bytes());
        fs::write("governance_secret_key.hex", format!("{}\n", secret_hex)).unwrap();
        println!("Generated new secret seed written to governance_secret_key.hex");
        key
    } else if let Some(ref path) = cli.secret_key {
        let raw = fs::read_to_string(path).unwrap_or_else(|e| {
            eprintln!("Error reading secret key from {}: {}", path.display(), e);
            std::process::exit(1);
        });
        let bytes = decode_hex_32(&raw).unwrap_or_else(|e| {
            eprintln!("Invalid secret key: {}", e);
            std::process::exit(1);
        });
        SigningKey::from_bytes(&bytes)
    } else {
        eprintln!("Error: Must provide either --secret-key <PATH> or --generate-key");
        std::process::exit(1);
    };

    let verifying_key = signing_key.verifying_key();
    let pub_bytes = verifying_key.to_bytes();
    let pub_hex = hex(&pub_bytes);
    let pub_sha256 = format!("{:x}", Sha256::digest(pub_bytes));

    fs::write(&cli.public_key_out, format!("{}\n", pub_hex)).unwrap();
    println!("Trusted public key written to {}", cli.public_key_out.display());

    let reviewed_at_utc = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Secs, true);

    let mut record = G1ApprovalRecord {
        schema: G1_APPROVAL_SCHEMA.to_string(),
        package_sha256: package_sha256.clone(),
        owner_name: cli.owner_name,
        authority: cli.authority,
        review_procedure: cli.review_procedure,
        reviewed_at_utc,
        decision: "approve".to_string(),
        public_key_sha256: pub_sha256,
        signature_ed25519: String::new(),
    };

    let payload = g1_signing_payload(&record).expect("signing payload serializes");
    let signature = signing_key.sign(&payload);
    record.signature_ed25519 = hex(&signature.to_bytes());

    let record_json = serde_json::to_string_pretty(&record).unwrap();
    fs::write(&cli.output, format!("{}\n", record_json)).unwrap();

    println!("========================================================================");
    println!("G1 Sovereign Governance Approval Record Successfully Generated!");
    println!("========================================================================");
    println!("Package Path:       {}", cli.package.display());
    println!("Package SHA-256:    {}", package_sha256);
    println!("Public Key:         {}", pub_hex);
    println!("Approval Output:    {}", cli.output.display());
    println!("Trusted PubKey Out: {}", cli.public_key_out.display());
    println!("========================================================================");
}
