use rustc_prism_core::PrismCompilerExtension;
use std::fs;

/// CLI for `rustc_prism_core` (pirtm_core adapter). Invoked by rust-av's build
/// via CLI boundary (separate crate; no path dependency).
///
/// Usage: pirtm-core-verify <descriptor.json> [--write <output_path>] [--av-manifest <path>]
///   descriptor.json     - JSON PrismΛV core module descriptor
///   --write <path>      - Write compiled unit file to this path
///   --av-manifest <path> - Path to .av manifest for tensor extraction (optional)
/// Prints "OK" + the descriptor's semantic_hash on success; exits nonzero on
/// axiomatic bound violation or parse error.
fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 2 {
        eprintln!("usage: pirtm-core-verify <descriptor.json> [--write <output_path>] [--av-manifest <path>]");
        std::process::exit(2);
    }
    
    let descriptor_path = &args[1];
    let mut write_path = None;
    let mut av_manifest_path = None;
    
    // Parse optional flags
    let mut i = 2;
    while i < args.len() {
        if args[i] == "--write" {
            if i + 1 >= args.len() {
                eprintln!("--write requires a path argument");
                std::process::exit(2);
            }
            write_path = Some(args[i + 1].clone());
            i += 2;
        } else if args[i] == "--av-manifest" {
            if i + 1 >= args.len() {
                eprintln!("--av-manifest requires a path argument");
                std::process::exit(2);
            }
            av_manifest_path = Some(args[i + 1].clone());
            i += 2;
        } else {
            eprintln!("unknown argument: {}", args[i]);
            std::process::exit(2);
        }
    }
    
    let descriptor_json = fs::read_to_string(descriptor_path).expect("read descriptor");

    let desc = if let Some(write_path) = write_path {
        let av_path = match av_manifest_path.as_deref() {
            Some(p) => p,
            None => {
                eprintln!("--av-manifest is required with --write (T2 tensor-correspondence is mandatory)");
                std::process::exit(2);
            }
        };
        PrismCompilerExtension::verify_and_write_module(&descriptor_json, &write_path, av_path)
    } else {
        PrismCompilerExtension::verify_and_lower_module(&descriptor_json)
    };
    
    match desc {
        Ok(desc) => {
            println!(
                "OK module={} version={} hash={} bound={}",
                desc.module_name, desc.version, desc.semantic_hash, desc.axiomatic_bound
            );
        }
        Err(e) => {
            eprintln!("pirtm-core HALT: {}", e);
            std::process::exit(4);
        }
    }
}
