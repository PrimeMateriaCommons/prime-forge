use clap::{Parser, Subcommand};
use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, exit};

#[derive(Parser)]
#[command(name = "av", about = "The Sovereign .av Architecture Toolchain")]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Scaffold a new sovereign .av application
    Init {
        #[arg(short, long)]
        domain: String,
    },
    /// Compile a .pirtm source into a .holo proof and .av artifact
    Build {
        #[arg(short, long)]
        file: String,
    },
    /// Enforce the Meta-Math (CSL) and structural checks on an .av file
    Check {
        #[arg(short, long)]
        file: String,
        #[arg(long)]
        quantum: bool,
    },
    /// Start the local Sovereign Web Server
    Run {
        #[arg(short, long, default_value = "8443")]
        port: u16,
    },
    /// Install the toolchain via docker.av
    Install,
    /// Verify the Operator Atlas (Meta-Math)
    Atlas {
        #[arg(short, long)]
        verify: bool,
    },
}

fn get_tool_path(tool_name: &str) -> PathBuf {
    if let Ok(av_home) = env::var("AV_HOME") {
        let path = PathBuf::from(av_home).join("bin").join(tool_name);
        if path.exists() {
            return path;
        }
    }
    if let Ok(exe) = env::current_exe() {
        if let Some(dir) = exe.parent() {
            let sibling = dir.join(tool_name);
            if sibling.exists() {
                return sibling;
            }
        }
    }
    PathBuf::from(tool_name)
}

fn dispatch(program: &str, args: &[&str]) -> i32 {
    let bin = get_tool_path(program);
    match Command::new(&bin).args(args).status() {
        Ok(status) => status.code().unwrap_or(1),
        Err(err) => {
            eprintln!("Failed to run {}: {err}", bin.display());
            1
        }
    }
}

fn init_project(domain: &str) -> i32 {
    let manifest_name = if domain.ends_with(".av") {
        domain.to_string()
    } else {
        format!("{domain}.av")
    };
    let manifest_path = Path::new(&manifest_name);
    if !manifest_path.exists() {
        let manifest = format!(
            "av: PIRTM-AV 1 sha256:0000000000000000000000000000000000000000000000000000000000000000 sha256:0000000000000000000000000000000000000000000000000000000000000000 sha256:0000000000000000000000000000000000000000000000000000000000000000\nlicense: \"Ξ-License v1.0\"\noperator: \"xi_cursor_standard_v1\"\nentropy_budget: 0.1\ntensors:\n  source_files: 1\n  index_html: \"PGh0bWw+PGJvZHk+PGgxPkhlbGxvIFNvdmVyZWlnbiBXZWI8L2gxPjwvYm9keT48L2h0bWw+\"\nmeta:\n  package: \"{domain}\"\n  timestamp: \"2026-12-10T00:00:00Z\"\nend:\n"
        );
        if let Err(err) = fs::write(manifest_path, manifest) {
            eprintln!("Failed to write {manifest_name}: {err}");
            return 1;
        }
    }
    let index_path = Path::new("index.html");
    if !index_path.exists() {
        let html = format!("<!doctype html>\n<html><head><title>{domain}</title></head><body><h1>{domain}</h1></body></html>\n");
        if let Err(err) = fs::write(index_path, html) {
            eprintln!("Failed to write index.html: {err}");
            return 1;
        }
    }
    println!("Project initialized ({manifest_name}). Run `av build` to compile, and `av run` to serve.");
    0
}

fn main() {
    let cli = Cli::parse();

    let code = match &cli.command {
        Commands::Init { domain } => init_project(domain),
        Commands::Build { file } => {
            println!("Building {file}...");
            dispatch("pirtm", &["build", file])
        }
        Commands::Check { file, quantum } => {
            println!("Running Meta-Math CSL Check on {file}...");
            let mut args = vec!["--csl", file.as_str()];
            if *quantum {
                args.push("--quantum");
            }
            let code = dispatch("av-schema-validate", &args);
            if code == 0 {
                println!("CSL Gate: PASS");
            } else {
                println!("CSL Gate: REJECTED");
            }
            code
        }
        Commands::Run { port } => {
            println!("Starting .av Server on port {port}...");
            let port_str = port.to_string();
            dispatch("node", &["prime-server/dist/server.js", "--port", &port_str])
        }
        Commands::Install => {
            println!("Installing .av Toolchain (docker.av)...");
            dispatch("pirtm", &["install", "--toolchain", "toolchain.docker.av"])
        }
        Commands::Atlas { verify } => {
            if *verify {
                println!("Verifying Operator Atlas (Meta-Math)...");
                dispatch("gate-decide", &["--verify-atlas"])
            } else {
                println!("Pass --verify to verify the Operator Atlas.");
                0
            }
        }
    };

    exit(code);
}
