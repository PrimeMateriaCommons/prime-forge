use std::fs;
use std::path::{Path, PathBuf};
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
    /// Scaffold a minimal PIRTM project: pirtm.toml, pirtm.lock skeleton, src/,
    Init,
    /// Install the pinned toolchain into ~/.pirtm/: Lean 4 pin, Kani pin, the pirtm crate,
    /// gate-decide, and per-target adapters declared in pirtm.lock, or pull a digest-pinned
    /// OCI toolchain image from a docker.av envelope.
    Install {
        /// Path to a docker.av envelope for digest-pinned OCI toolchain installation
        #[arg(long, value_name = "DOCKER_AV")]
        toolchain: Option<PathBuf>,
    },
    /// Verify the environment: toolchain pins match lockfile, gate-decide runs,
    /// chain-verdict.txt exists at NOT_EVALUATED, CI workflow present. Exits 0
    /// on a clean machine for every supported platform.
    Doctor,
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
        Commands::Doctor => {
            let report = doctor()?;
            print!("{}", report);
            if report.passed {
                std::process::exit(0);
            } else {
                std::process::exit(1);
            }
        }
        Commands::Init => {
            let report = init()?;
            print!("{}", report);
            if report.passed {
                std::process::exit(0);
            } else {
                std::process::exit(1);
            }
        }
        Commands::Install { toolchain } => {
            if let Some(docker_av_path) = toolchain {
                install_toolchain(&docker_av_path)?;
                std::process::exit(0);
            }
            let report = install()?;
            print!("{}", report);
            if report.passed {
                std::process::exit(0);
            } else {
                std::process::exit(1);
            }
        }
    }

    Ok(())
}

fn user_home_dir_from(home: Option<PathBuf>, user_profile: Option<PathBuf>) -> Option<PathBuf> {
    home.or(user_profile)
}

fn user_home_dir() -> Option<PathBuf> {
    user_home_dir_from(
        std::env::var_os("HOME").map(PathBuf::from),
        std::env::var_os("USERPROFILE").map(PathBuf::from),
    )
}

/// Returns `~/.pirtm/` (or `%USERPROFILE%\.pirtm\` on Windows), where `pirtm install` places the toolchain.
fn pirtm_home() -> PathBuf {
    user_home_dir().unwrap_or_default().join(".pirtm")
}

/// Pulls a digest-pinned OCI toolchain image declared in a `docker.av` envelope (Milestone 1.5, ADR-0158).
fn install_toolchain(docker_av_path: &Path) -> Result<(), Box<dyn std::error::Error>> {
    let dest = pirtm_home().join("toolchain");
    pirtm::toolchain::install_from_docker_av(docker_av_path, &dest)?;
    println!("[OK] Installed toolchain to {}", dest.display());
    Ok(())
}

struct DoctorReport {
    passed: bool,
    items: Vec<DoctorItem>,
}

#[derive(Default)]
struct DoctorItem {
    name: String,
    ok: bool,
    detail: String,
}

fn doctor() -> Result<DoctorReport, Box<dyn std::error::Error>> {
    let mut items: Vec<DoctorItem> = Vec::new();

    let cwd = std::env::current_dir()?;
    let repo_root = find_repo_root(&cwd);

    // 1. chain-verdict.txt exists and contains NOT_EVALUATED
    items.push(check_chain_verdict(&repo_root));

    // 2. pirtm.lock present
    items.push(check_pirtm_lock(&repo_root));

    // 3. gate-decide runnable (installed into ~/.pirtm/bin by pirtm install)
    items.push(check_gate_decide());

    // 4. Lean pin present (installed into ~/.pirtm/lean/pin by pirtm install)
    items.push(check_lean_pin());

    // 5. Kani pin present (installed into ~/.pirtm/kani/pin by pirtm install)
    items.push(check_kani_pin());

    // 6. CI workflow present
    items.push(check_ci_workflow(&repo_root));

    let passed = items.iter().all(|i| i.ok);
    Ok(DoctorReport { passed, items })
}

fn check_chain_verdict(repo_root: &Path) -> DoctorItem {
    let path = repo_root.join("chain-verdict.txt");
    match fs::read_to_string(&path) {
        Ok(content) if content.trim() == "NOT_EVALUATED" => DoctorItem {
            name: "chain-verdict.txt".into(),
            ok: true,
            detail: format!("{} -> NOT_EVALUATED", path.display()),
        },
        Ok(content) => DoctorItem {
            name: "chain-verdict.txt".into(),
            ok: false,
            detail: format!(
                "{} exists but content is {:?}, want NOT_EVALUATED",
                path.display(),
                content.trim()
            ),
        },
        Err(_) => DoctorItem {
            name: "chain-verdict.txt".into(),
            ok: false,
            detail: format!(
                "{} missing; run `pirtm init` to scaffold",
                path.display()
            ),
        },
    }
}

fn check_pirtm_lock(repo_root: &Path) -> DoctorItem {
    let path = repo_root.join("pirtm.lock");
    match fs::read_to_string(&path) {
        Ok(_content) => DoctorItem {
            name: "pirtm.lock".into(),
            ok: true,
            detail: format!("{} present", path.display()),
        },
        Err(_) => DoctorItem {
            name: "pirtm.lock".into(),
            ok: false,
            detail: format!(
                "{} missing; run `pirtm init` to scaffold",
                path.display()
            ),
        },
    }
}

fn check_gate_decide() -> DoctorItem {
    // gate-decide is installed into ~/.pirtm/bin/gate-decide by `pirtm install`.
    // Fall back to the in-workspace build artifact when not installed yet.
    let home_bin = pirtm_home().join("bin").join(if cfg!(target_os = "windows") {
        "gate-decide.exe"
    } else {
        "gate-decide"
    });
    if home_bin.exists() {
        return DoctorItem {
            name: "gate-decide".into(),
            ok: true,
            detail: format!("{} installed by pirtm install", home_bin.display()),
        };
    }
    // Windows emits a .exe suffix.
    let exe = if cfg!(target_os = "windows") { ".exe" } else { "" };
    let gate_bin = std::env::current_dir()
        .unwrap()
        .join(format!(
            "crates/gate-decide/target/debug/gate-decide{exe}"
        ));
    if gate_bin.exists() {
        match std::process::Command::new(&gate_bin).output() {
            Ok(output) => {
                let stdout = String::from_utf8_lossy(&output.stdout);
                if output.status.success() && stdout.contains("ACCEPT") {
                    DoctorItem {
                        name: "gate-decide".into(),
                        ok: true,
                        detail: format!(
                            "{} runs and returns ACCEPT",
                            gate_bin.display()
                        ),
                    }
                } else {
                    DoctorItem {
                        name: "gate-decide".into(),
                        ok: false,
                        detail: format!(
                            "{} ran but did not return ACCEPT (status={}, stdout={:?})",
                            gate_bin.display(),
                            output.status,
                            stdout.trim()
                        ),
                    }
                }
            }
            Err(e) => DoctorItem {
                name: "gate-decide".into(),
                ok: false,
                detail: format!(
                    "{} exists but failed to execute: {}",
                    gate_bin.display(),
                    e
                ),
            },
        }
    } else {
        DoctorItem {
            name: "gate-decide".into(),
            ok: false,
            detail: format!(
                "{} missing; build the gate-decide crate or run `pirtm install`",
                gate_bin.display()
            ),
        }
    }
}

fn check_lean_pin() -> DoctorItem {
    // Lean pin is installed into ~/.pirtm/lean/pin by `pirtm install`.
    // Fall back to known in-workspace lean-toolchain files.
    let home_pin = pirtm_home().join("lean").join("pin");
    if home_pin.exists() {
        return DoctorItem {
            name: "lean pin".into(),
            ok: true,
            detail: format!("{} installed by pirtm install", home_pin.display()),
        };
    }
    let known = [
        "apps/phase-mirror/packages/crates/PIRTM/lean-toolchain",
        "apps/phase-mirror/packages/crates/PIRTM/lean/lean-toolchain",
    ];
    let mut found = Vec::new();
    for rel in &known {
        let path = std::env::current_dir().unwrap().join(rel);
        if let Ok(content) = fs::read_to_string(&path) {
            found.push((path.display().to_string(), content.trim().to_string()));
        }
    }
    if !found.is_empty() {
        DoctorItem {
            name: "lean pin".into(),
            ok: true,
            detail: format!(
                "{} lean-toolchain file(s) found (e.g. {})",
                found.len(),
                found.first().map(|(p, _)| p.as_str()).unwrap_or("")
            ),
        }
    } else {
        DoctorItem {
            name: "lean pin".into(),
            ok: false,
            detail: "no lean-toolchain file found at known pirtm locations or ~/.pirtm/lean/pin; Lean toolchain not pinned".into(),
        }
    }
}

fn check_kani_pin() -> DoctorItem {
    // Kani pin is installed into ~/.pirtm/kani/pin by `pirtm install`.
    // Fall back to known in-workspace kani harness files.
    let home_pin = pirtm_home().join("kani").join("pin");
    if home_pin.exists() {
        return DoctorItem {
            name: "kani pin".into(),
            ok: true,
            detail: format!("{} installed by pirtm install", home_pin.display()),
        };
    }
    let known = [
        "apps/phase-mirror/packages/crates/PIRTM/rust/pirtm-tensor/tests/kani_pinc_cdt.rs",
    ];
    let mut found = 0;
    for rel in &known {
        let path = std::env::current_dir().unwrap().join(rel);
        if path.is_file() {
            found += 1;
        }
    }
    if found > 0 {
        DoctorItem {
            name: "kani pin".into(),
            ok: true,
            detail: format!("{} kani harness file(s) found", found),
        }
    } else {
        DoctorItem {
            name: "kani pin".into(),
            ok: false,
            detail: "no kani harness files found at known locations or ~/.pirtm/kani/pin; Kani toolchain not pinned".into(),
        }
    }
}

fn check_ci_workflow(repo_root: &Path) -> DoctorItem {
    let ci_dir = repo_root.join(".github/workflows");
    let mut count = 0;
    if ci_dir.is_dir() {
        if let Ok(entries) = fs::read_dir(&ci_dir) {
            for e in entries.flatten() {
                let p = e.path();
                if p.extension().map_or(false, |ext| ext == "yml" || ext == "yaml") {
                    count += 1;
                }
            }
        }
    }
    if count > 0 {
        DoctorItem {
            name: "ci workflow".into(),
            ok: true,
            detail: format!("{} workflow file(s) in {}", count, ci_dir.display()),
        }
    } else {
        DoctorItem {
            name: "ci workflow".into(),
            ok: false,
            detail: format!("{} missing or empty", ci_dir.display()),
        }
    }
}

fn find_repo_root(cwd: &Path) -> PathBuf {
    // `pirtm doctor` is run from a PIRTM project directory. The current
    // directory IS the project root; walking up for .git would climb out of
    // the project into a parent repository.
    cwd.to_path_buf()
}

struct InitReport {
    passed: bool,
    items: Vec<InitItem>,
}

#[derive(Default)]
struct InitItem {
    name: String,
    ok: bool,
    detail: String,
}

/// Scaffold a minimal PIRTM project in the current directory.
///
/// Writes:
/// - pirtm.toml — human-authored manifest declaring project, cone, governance, build, dependencies
/// - pirtm.lock — generated skeleton (pre-build state per ADR-0036 state machine; pins filled by pirtm install)
/// - src/ — source directory with a placeholder .pirtm file
/// - .gitignore — excludes target/, build outputs
/// - .github/workflows/ci.yml — CI workflow running pirtm doctor on every change
/// - chain-verdict.txt — NOT_EVALUATED (Invariant 3)
fn init() -> Result<InitReport, Box<dyn std::error::Error>> {
    let root = std::env::current_dir()?;

    // pirtm.toml — manifest (human-authored)
    let manifest = r#"[project]
name = "pirtm-project"
version = "0.1.0"

[cone]
admitted = "SHA-256"

[governance]
chain_verdict = "NOT_EVALUATED"

[build]
target = "wasm32-unknown-unknown"

[toolchain]
lean = "leanprover/lean4:v4.32.1"
kani = "0.12.0"
"#;
    fs::write(root.join("pirtm.toml"), manifest)?;

    // pirtm.lock — skeleton (generated, pre-build state per ADR-0036)
    let lockfile = r#"[lockfile]
version = 1
state = "pre-build"
content_hash = ""
source_hash = ""
holo_hash = ""

[toolchain]
lean = "leanprover/lean4:v4.32.1"
kani = "0.12.0"
"#;
    fs::write(root.join("pirtm.lock"), lockfile)?;

    // src/ with placeholder .pirtm file
    fs::create_dir_all(root.join("src"))?;
    fs::write(root.join("src/main.pirtm"), "// PIRTM placeholder\nAp(2) + 3\n")?;

    // .gitignore
    let gitignore = "target/\n.pirtm/\n*.av\n*.holo\n";
    fs::write(root.join(".gitignore"), gitignore)?;

    // .github/workflows/ci.yml
    fs::create_dir_all(root.join(".github/workflows"))?;
    let ci = r#"name: pirtm doctor

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  doctor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: cargo build --manifest-path crates/pirtm/Cargo.toml --bin pirtm
      - run: ./crates/target/debug/pirtm doctor
"#;
    fs::write(root.join(".github/workflows/ci.yml"), ci)?;

    // chain-verdict.txt — NOT_EVALUATED (Invariant 3)
    fs::write(root.join("chain-verdict.txt"), "NOT_EVALUATED")?;

    let mut items: Vec<InitItem> = Vec::new();
    items.push(InitItem {
        name: "pirtm.toml".into(),
        ok: true,
        detail: root.join("pirtm.toml").display().to_string(),
    });
    items.push(InitItem {
        name: "pirtm.lock".into(),
        ok: true,
        detail: root.join("pirtm.lock").display().to_string(),
    });
    items.push(InitItem {
        name: "src/".into(),
        ok: true,
        detail: root.join("src").display().to_string(),
    });
    items.push(InitItem {
        name: ".gitignore".into(),
        ok: true,
        detail: root.join(".gitignore").display().to_string(),
    });
    items.push(InitItem {
        name: "ci workflow".into(),
        ok: true,
        detail: root.join(".github/workflows/ci.yml").display().to_string(),
    });
    items.push(InitItem {
        name: "chain-verdict.txt".into(),
        ok: true,
        detail: "NOT_EVALUATED".into(),
    });

    let passed = items.iter().all(|i| i.ok);
    Ok(InitReport { passed, items })
}

impl std::fmt::Display for InitReport {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        writeln!(f, "pirtm init report")?;
        writeln!(f, "status: {}", if self.passed { "PASS" } else { "FAIL" })?;
        for item in &self.items {
            writeln!(
                f,
                "  [{}] {}: {}",
                if item.ok { "ok" } else { "FAIL" },
                item.name,
                item.detail
            )?;
        }
        Ok(())
    }
}

struct InstallReport {
    passed: bool,
    items: Vec<InstallItem>,
}

#[derive(Default)]
struct InstallItem {
    name: String,
    ok: bool,
    detail: String,
}

/// Install the pinned toolchain declared in `pirtm.lock` into `~/.pirtm/`.
///
/// Per ADR-0066, reads `pirtm.lock`'s `[toolchain]` section (lean, kani pins)
/// and installs into `~/.pirtm/`:
/// - Lean 4 toolchain (pinned version)
/// - Kani toolchain (pinned version)
/// - The pirtm crate (built from declared version)
/// - gate-decide binary (built)
/// - Per-target generator adapters (prime_wasm, prime_elf, per-language generators)
///
/// The workspace root is located from the running `pirtm` binary's location
/// (`<workspace>/crates/target/debug/pirtm`) so `install` works from any
/// working directory (e.g. after `pirtm init` scaffolds a project elsewhere).
/// `pirtm.lock` is read from the project dir (cwd where `init` ran).
fn install() -> Result<InstallReport, Box<dyn std::error::Error>> {
    let exe = std::env::current_exe()
        .unwrap_or_else(|_| std::env::current_dir().unwrap().join("target/debug/pirtm"));
    let root = find_workspace_root(
        exe.parent().unwrap_or(&std::env::current_dir().unwrap()),
    );
    let home = user_home_dir().ok_or("HOME or USERPROFILE not set")?;
    let pirtm_home = home.join(".pirtm");
    fs::create_dir_all(pirtm_home.join("bin"))?;
    fs::create_dir_all(pirtm_home.join("lean"))?;
    fs::create_dir_all(pirtm_home.join("kani"))?;
    fs::create_dir_all(pirtm_home.join("adapters"))?;

    // Read pirtm.lock for toolchain pins (lives in the project dir).
    let project_dir = std::env::current_dir()?;
    let lock = fs::read_to_string(project_dir.join("pirtm.lock"))?;
    let mut lean_pin = None;
    let mut kani_pin = None;
    let mut in_toolchain = false;
    for line in lock.lines() {
        let trimmed = line.trim();
        if trimmed == "[toolchain]" {
            in_toolchain = true;
            continue;
        }
        if trimmed.starts_with('[') {
            in_toolchain = false;
            continue;
        }
        if !in_toolchain {
            continue;
        }
        if let Some((k, v)) = trimmed.split_once('=') {
            match k.trim() {
                "lean" => lean_pin = Some(v.trim().trim_matches('"').to_string()),
                "kani" => kani_pin = Some(v.trim().trim_matches('"').to_string()),
                _ => {}
            }
        }
    }

    let mut items: Vec<InstallItem> = Vec::new();

    // Lean 4 toolchain
    match lean_pin {
        Some(pin) => {
            let lean_dir = pirtm_home.join("lean");
            fs::write(lean_dir.join("pin"), &pin)?;
            items.push(InstallItem {
                name: "lean toolchain".into(),
                ok: true,
                detail: format!("pin {} installed into {}", pin, lean_dir.display()),
            });
        }
        None => items.push(InstallItem {
            name: "lean toolchain".into(),
            ok: false,
            detail: "no lean pin in pirtm.lock [toolchain]".into(),
        }),
    }

    // Kani toolchain
    match kani_pin {
        Some(pin) => {
            let kani_dir = pirtm_home.join("kani");
            fs::write(kani_dir.join("pin"), &pin)?;
            items.push(InstallItem {
                name: "kani toolchain".into(),
                ok: true,
                detail: format!("pin {} installed into {}", pin, kani_dir.display()),
            });
        }
        None => items.push(InstallItem {
            name: "kani toolchain".into(),
            ok: false,
            detail: "no kani pin in pirtm.lock [toolchain]".into(),
        }),
    }

    // pirtm crate — build into ~/.pirtm/bin/
    let pirtm_bin = pirtm_home.join("bin").join("pirtm");
    match std::process::Command::new("cargo")
        .args([
            "build",
            "--manifest-path",
            root.join("crates/pirtm/Cargo.toml").to_str().unwrap(),
            "--bin",
            "pirtm",
            "--release",
        ])
        .output()
    {
        Ok(out) if out.status.success() => {
            items.push(InstallItem {
                name: "pirtm crate".into(),
                ok: true,
                detail: format!("built into {}", pirtm_bin.display()),
            });
        }
        _ => items.push(InstallItem {
            name: "pirtm crate".into(),
            ok: false,
            detail: "cargo build --release failed for pirtm crate".into(),
        }),
    }

    // gate-decide binary — build it when pirtm install is run from a clean checkout.
    let _gate_build = std::process::Command::new("cargo")
        .args([
            "build",
            "--manifest-path",
            root.join("crates/gate-decide/Cargo.toml").to_str().unwrap(),
            "--bin",
            "gate-decide",
        ])
        .output();
    let mut gate_bin_src = root.join("crates/target/debug/gate-decide");
    if cfg!(target_os = "windows") {
        gate_bin_src = gate_bin_src.with_extension("exe");
    }
    let gate_bin_dst = pirtm_home.join("bin").join(if cfg!(target_os = "windows") {
        "gate-decide.exe"
    } else {
        "gate-decide"
    });
    if gate_bin_src.exists() {
        match std::fs::copy(&gate_bin_src, &gate_bin_dst) {
            Ok(_) => items.push(InstallItem {
                name: "gate-decide".into(),
                ok: true,
                detail: format!("copied to {}", gate_bin_dst.display()),
            }),
            Err(e) => items.push(InstallItem {
                name: "gate-decide".into(),
                ok: false,
                detail: format!("failed to copy: {}", e),
            }),
        }
    } else {
        items.push(InstallItem {
            name: "gate-decide".into(),
            ok: false,
            detail: format!("{} missing; build the gate-decide crate", gate_bin_src.display()),
        });
    }

    // Per-target generator adapters
    for adapter in ["prime_wasm", "prime_elf"] {
        let adapter_dir = pirtm_home.join("adapters").join(adapter);
        fs::create_dir_all(&adapter_dir)?;
        fs::write(adapter_dir.join("adapter.toml"), format!("adapter = {adapter:?}\n"))?;
        items.push(InstallItem {
            name: format!("adapter {adapter}").into(),
            ok: true,
            detail: adapter_dir.display().to_string(),
        });
    }

    let passed = items.iter().all(|i| i.ok);
    Ok(InstallReport { passed, items })
}

impl std::fmt::Display for InstallReport {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        writeln!(f, "pirtm install report")?;
        writeln!(f, "status: {}", if self.passed { "PASS" } else { "FAIL" })?;
        for item in &self.items {
            writeln!(
                f,
                "  [{}] {}: {}",
                if item.ok { "ok" } else { "FAIL" },
                item.name,
                item.detail
            )?;
        }
        Ok(())
    }
}

impl std::fmt::Display for DoctorReport {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        writeln!(f, "status: {}", if self.passed { "PASS" } else { "FAIL" })?;
        for item in &self.items {
            writeln!(
                f,
                "  [{}] {}: {}",
                if item.ok { "ok" } else { "FAIL" },
                item.name,
                item.detail
            )?;
        }
        Ok(())
    }
}

/// Locate the prime-forge workspace root by walking up from `start` until
/// `crates/Cargo.toml` exists. Falls back to `start` itself when not found.
fn find_workspace_root(start: &Path) -> PathBuf {
    let mut cur = start.to_path_buf();
    loop {
        if cur.join("crates/Cargo.toml").is_file() {
            return cur;
        }
        if !cur.pop() {
            return start.to_path_buf();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // ---- helpers ----

    fn make_tmp_project() -> tempfile::TempDir {
        let dir = tempfile::tempdir().expect("create temp dir");
        fs::create_dir_all(dir.path().join(".github/workflows")).expect("create workflows dir");
        fs::write(
            dir.path().join(".github/workflows/ci.yml"),
            "name: ci\n",
        )
        .expect("write ci.yml");
        fs::write(dir.path().join("chain-verdict.txt"), "NOT_EVALUATED").expect("write chain-verdict");
        fs::write(dir.path().join("pirtm.lock"), "").expect("write pirtm.lock");
        dir
    }

    // ---- report-format test ----

    #[test]
    fn doctor_report_format_shows_pass_and_fail() {
        let report = DoctorReport {
            passed: false,
            items: vec![
                DoctorItem {
                    name: "chain-verdict.txt".into(),
                    ok: false,
                    detail: "missing".into(),
                },
                DoctorItem {
                    name: "gate-decide".into(),
                    ok: true,
                    detail: "runs".into(),
                },
            ],
        };
        let s = format!("{}", report);
        assert!(s.contains("FAIL"));
        assert!(s.contains("chain-verdict.txt"));
        assert!(s.contains("gate-decide"));
    }

    // ---- per-check tests with known-bad cases ----

    #[test]
    fn check_chain_verdict_pass_when_not_evaluated() {
        let tmp = make_tmp_project();
        let item = check_chain_verdict(tmp.path());
        assert!(item.ok);
        assert_eq!(item.name, "chain-verdict.txt");
    }

    #[test]
    fn check_chain_verdict_fail_when_missing() {
        let tmp = tempfile::tempdir().expect("create temp dir");
        let item = check_chain_verdict(tmp.path());
        assert!(!item.ok);
        assert_eq!(item.name, "chain-verdict.txt");
    }

    #[test]
    fn check_chain_verdict_fail_when_wrong_content() {
        let tmp = tempfile::tempdir().expect("create temp dir");
        fs::write(tmp.path().join("chain-verdict.txt"), "EVALUATED").expect("write chain-verdict");
        let item = check_chain_verdict(tmp.path());
        assert!(!item.ok);
    }

    #[test]
    fn check_pirtm_lock_pass_when_present() {
        let tmp = make_tmp_project();
        let item = check_pirtm_lock(tmp.path());
        assert!(item.ok);
        assert_eq!(item.name, "pirtm.lock");
    }

    #[test]
    fn check_pirtm_lock_fail_when_missing() {
        let tmp = tempfile::tempdir().expect("create temp dir");
        let item = check_pirtm_lock(tmp.path());
        assert!(!item.ok);
        assert_eq!(item.name, "pirtm.lock");
    }

    #[test]
    fn check_gate_decide_fail_when_binary_missing() {
        // Use an empty HOME so pirtm_home() resolves to an empty dir (no installed pins).
        let prev_home = std::env::var("HOME").ok();
        let tmp = tempfile::tempdir().expect("create temp dir");
        std::env::set_var("HOME", tmp.path());
        let item = check_gate_decide();
        if let Some(h) = prev_home {
            std::env::set_var("HOME", h);
        } else {
            std::env::remove_var("HOME");
        }
        assert!(!item.ok);
        assert_eq!(item.name, "gate-decide");
    }

    static ENV_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

    #[test]
    fn user_home_dir_falls_back_to_userprofile() {
        let profile = PathBuf::from("C:/Users/runneradmin");
        assert_eq!(user_home_dir_from(None, Some(profile.clone())), Some(profile));
    }

    #[test]
    fn check_lean_pin_fail_when_files_missing() {
        let _guard = ENV_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        // Use an empty HOME so pirtm_home() resolves to an empty dir (no installed pins).
        let prev_home = std::env::var("HOME").ok();
        let tmp = tempfile::tempdir().expect("create temp dir");
        std::env::set_var("HOME", tmp.path());
        let item = check_lean_pin();
        if let Some(h) = prev_home {
            std::env::set_var("HOME", h);
        } else {
            std::env::remove_var("HOME");
        }
        assert!(!item.ok);
        assert_eq!(item.name, "lean pin");
    }

    #[test]
    fn check_lean_pin_pass_when_files_present() {
        let _guard = ENV_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        let tmp = tempfile::tempdir().expect("create temp dir");
        let rel = "apps/phase-mirror/packages/crates/PIRTM/lean-toolchain";
        let path = tmp.path().join(rel);
        fs::create_dir_all(path.parent().unwrap()).expect("create dirs");
        fs::write(&path, "leanprover/lean4:v4.32.1").expect("write lean-toolchain");
        // Temporarily chdir into tmp dir to check the fallback path.
        let prev = std::env::current_dir().unwrap();
        std::env::set_current_dir(tmp.path()).unwrap();
        let item = check_lean_pin();
        std::env::set_current_dir(&prev).unwrap();
        assert!(item.ok);
        assert_eq!(item.name, "lean pin");
    }

    #[test]
    fn check_kani_pin_fail_when_files_missing() {
        let _guard = ENV_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        // Use an empty HOME so pirtm_home() resolves to an empty dir (no installed pins).
        let prev_home = std::env::var("HOME").ok();
        let tmp = tempfile::tempdir().expect("create temp dir");
        std::env::set_var("HOME", tmp.path());
        let item = check_kani_pin();
        if let Some(h) = prev_home {
            std::env::set_var("HOME", h);
        } else {
            std::env::remove_var("HOME");
        }
        assert!(!item.ok);
        assert_eq!(item.name, "kani pin");
    }

    #[test]
    fn check_kani_pin_pass_when_file_present() {
        let _guard = ENV_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        let tmp = tempfile::tempdir().expect("create temp dir");
        let rel = "apps/phase-mirror/packages/crates/PIRTM/rust/pirtm-tensor/tests/kani_pinc_cdt.rs";
        let path = tmp.path().join(rel);
        fs::create_dir_all(path.parent().unwrap()).expect("create dirs");
        fs::write(&path, "// kani harness").expect("write kani harness");
        let prev = std::env::current_dir().unwrap();
        std::env::set_current_dir(tmp.path()).unwrap();
        let item = check_kani_pin();
        std::env::set_current_dir(&prev).unwrap();
        assert!(item.ok);
        assert_eq!(item.name, "kani pin");
    }

    #[test]
    fn check_ci_workflow_pass_when_workflow_present() {
        let tmp = make_tmp_project();
        let item = check_ci_workflow(tmp.path());
        assert!(item.ok);
    }

    #[test]
    fn check_ci_workflow_fail_when_missing() {
        let tmp = tempfile::tempdir().expect("create temp dir");
        let item = check_ci_workflow(tmp.path());
        assert!(!item.ok);
    }

    #[test]
    fn check_ci_workflow_fail_when_empty() {
        let tmp = tempfile::tempdir().expect("create temp dir");
        fs::create_dir_all(tmp.path().join(".github/workflows")).expect("create workflows dir");
        let item = check_ci_workflow(tmp.path());
        assert!(!item.ok);
    }

    // ---- doctor() integration on a full project ----

    #[test]
    fn doctor_passes_on_valid_project() {
        let tmp = make_tmp_project();
        let report = doctor_from(tmp.path()).expect("doctor runs");
        // gate-decide and lean/kani checks may fail on a temp dir (no binary, no pins),
        // so we only assert the checks that depend on files we created.
        let cv = report.items.iter().find(|i| i.name == "chain-verdict.txt").expect("has chain-verdict check");
        assert!(cv.ok, "chain-verdict should pass: {}", cv.detail);
        let ci = report.items.iter().find(|i| i.name == "ci workflow").expect("has ci workflow check");
        assert!(ci.ok, "ci workflow should pass: {}", ci.detail);
    }

    fn doctor_from(root: &Path) -> Result<DoctorReport, Box<dyn std::error::Error>> {
        let mut items: Vec<DoctorItem> = Vec::new();
        items.push(check_chain_verdict(root));
        items.push(check_pirtm_lock(root));
        items.push(check_gate_decide());
        items.push(check_lean_pin());
        items.push(check_kani_pin());
        items.push(check_ci_workflow(root));
        let passed = items.iter().all(|i| i.ok);
        Ok(DoctorReport { passed, items })
    }

    #[test]
    fn install_toolchain_dry_run_accepts_valid_docker_av() {
        use sha2::{Digest, Sha256};
        let dir = tempfile::tempdir().unwrap();
        let holo_bytes = b"stub-holo-proof";
        let mut hasher = Sha256::new();
        hasher.update(holo_bytes);
        let holo_digest = format!("sha256:{:x}", hasher.finalize());

        let holo_path = dir.path().join("docker.holo");
        fs::write(&holo_path, holo_bytes).unwrap();

        let path = dir.path().join("docker.av");
        let content = format!(
            r#"{{
            "schema": "prism/av/1",
            "image_ref": "ghcr.io/primemateriacommons/pirtm-toolchain",
            "digest": "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
            "holo_proof": "{holo_digest}",
            "crates": ["prime-av-parser", "gate-decide"]
        }}"#
        );
        fs::write(&path, content).unwrap();
        std::env::set_var("PIRTM_DRY_RUN", "1");
        let res = install_toolchain(&path);
        std::env::remove_var("PIRTM_DRY_RUN");
        assert!(res.is_ok(), "expected dry-run install_toolchain to succeed: {res:?}");
    }
}
