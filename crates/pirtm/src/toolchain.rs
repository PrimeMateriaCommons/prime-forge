//! Sovereign `docker.av` toolchain installer (Milestone 1.5, ADR-0158).
//!
//! 1. Fail-closed `.holo` proof verification via `uorust-cone-bridge`.
//! 2. Substrate-independent OCI pull via `oci-client` (no Docker daemon).
//! 3. Safe `.tar.gz` layer extraction with Zip-Slip / path-traversal protection.

use flate2::read::GzDecoder;
use oci_client::client::{ClientConfig, ClientProtocol};
use oci_client::secrets::RegistryAuth;
use oci_client::{Client, Reference};
use prime_av_parser::DockerAvEnvelope;
use sha2::{Digest, Sha256};
use std::fmt;
use std::fs;
use std::io::Read;
use std::path::{Component, Path, PathBuf};
use tar::Archive;

#[derive(Debug)]
pub enum ToolchainError {
    Io(std::io::Error),
    Av(prime_av_parser::DockerAvError),
    MissingHoloFile(PathBuf),
    HoloDigestMismatch { expected: String, actual: String },
    ConeBridgeFailed(String),
    OciReference(String),
    OciPull(String),
    PathTraversal(PathBuf),
}

impl fmt::Display for ToolchainError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Io(e) => write!(f, "I/O error: {e}"),
            Self::Av(e) => write!(f, "docker.av error: {e}"),
            Self::MissingHoloFile(p) => write!(f, "missing .holo proof file: {}", p.display()),
            Self::HoloDigestMismatch { expected, actual } => {
                write!(f, ".holo digest mismatch: expected {expected}, got {actual}")
            }
            Self::ConeBridgeFailed(msg) => write!(f, "uorust-cone-bridge failed: {msg}"),
            Self::OciReference(msg) => write!(f, "invalid OCI reference: {msg}"),
            Self::OciPull(msg) => write!(f, "OCI pull failed: {msg}"),
            Self::PathTraversal(p) => {
                write!(f, "refusing path traversal in OCI layer: {}", p.display())
            }
        }
    }
}

impl std::error::Error for ToolchainError {}

impl From<std::io::Error> for ToolchainError {
    fn from(e: std::io::Error) -> Self {
        Self::Io(e)
    }
}

impl From<prime_av_parser::DockerAvError> for ToolchainError {
    fn from(e: prime_av_parser::DockerAvError) -> Self {
        Self::Av(e)
    }
}

/// Resolves the `.holo` proof from a sibling file if present, or fetches it
/// directly from the OCI registry by `env.holo_proof` digest, then verifies in-process:
/// 1. Its SHA-256 matches `env.holo_proof`.
/// 2. `uorust_cone_bridge::build_report` confirms `cone_preserved == true` (panic/timeout guarded).
pub fn verify_holo_proof(
    docker_av_path: &Path,
    env: &DockerAvEnvelope,
) -> Result<PathBuf, ToolchainError> {
    let holo_path = docker_av_path.with_extension("holo");
    let bytes = if holo_path.exists() {
        fs::read(&holo_path)?
    } else {
        fetch_holo_blob_from_oci(env).map_err(|_| ToolchainError::MissingHoloFile(holo_path.clone()))?
    };

    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let actual = format!("sha256:{:x}", hasher.finalize());
    if actual != env.holo_proof {
        return Err(ToolchainError::HoloDigestMismatch {
            expected: env.holo_proof.clone(),
            actual,
        });
    }

    let holo_str = holo_path.display().to_string();
    let (tx, rx) = std::sync::mpsc::channel();
    std::thread::spawn(move || {
        let res = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            uorust_cone_bridge::build_report(&holo_str, &bytes)
        }));
        let _ = tx.send(res);
    });

    let report = rx
        .recv_timeout(std::time::Duration::from_secs(10))
        .map_err(|_| ToolchainError::ConeBridgeFailed("uorust-cone-bridge timed out".into()))?
        .map_err(|_| ToolchainError::ConeBridgeFailed("uorust-cone-bridge panicked".into()))?;

    if !report.cone_preserved {
        return Err(ToolchainError::ConeBridgeFailed(
            report
                .delta_finding
                .unwrap_or_else(|| "cone_preserved is false".into()),
        ));
    }

    Ok(holo_path)
}

fn fetch_holo_blob_from_oci(env: &DockerAvEnvelope) -> Result<Vec<u8>, ToolchainError> {
    let pull_ref = env.pull_reference();
    let reference: Reference = pull_ref
        .parse()
        .map_err(|e| ToolchainError::OciReference(format!("{pull_ref}: {e}")))?;
    let is_local =
        env.image_ref.starts_with("localhost:") || env.image_ref.starts_with("127.0.0.1:");
    let rt = tokio::runtime::Runtime::new()?;
    let holo_digest = env.holo_proof.clone();
    rt.block_on(async move {
        let config = ClientConfig {
            protocol: if is_local {
                ClientProtocol::Http
            } else {
                ClientProtocol::Https
            },
            ..Default::default()
        };
        let client = Client::new(config);
        let auth = match (
            std::env::var("PIRTM_REGISTRY_USER"),
            std::env::var("PIRTM_REGISTRY_TOKEN"),
        ) {
            (Ok(user), Ok(token)) => RegistryAuth::Basic(user, token),
            _ => RegistryAuth::Anonymous,
        };
        client
            .auth(&reference, &auth, oci_client::RegistryOperation::Pull)
            .await
            .map_err(|e| ToolchainError::OciPull(e.to_string()))?;
        let mut buf = Vec::new();
        client
            .pull_blob(&reference, holo_digest.as_str(), &mut buf)
            .await
            .map_err(|e| ToolchainError::OciPull(e.to_string()))?;
        Ok(buf)
    })
}

/// Safely extracts a `.tar.gz` OCI layer into `dest_dir`, rejecting any path traversal.
pub fn extract_tar_gz_safe<R: Read>(reader: R, dest_dir: &Path) -> Result<(), ToolchainError> {
    fs::create_dir_all(dest_dir)?;
    let gz = GzDecoder::new(reader);
    let mut archive = Archive::new(gz);

    for entry in archive.entries()? {
        let mut entry = entry?;
        let rel_path = entry.path()?.into_owned();

        if rel_path.components().any(|c| {
            matches!(
                c,
                Component::ParentDir | Component::RootDir | Component::Prefix(_)
            )
        }) {
            return Err(ToolchainError::PathTraversal(rel_path));
        }

        let target = dest_dir.join(&rel_path);
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent)?;
        }
        entry.unpack(&target)?;

        #[cfg(unix)]
        if rel_path.starts_with("bin/") && target.is_file() {
            use std::os::unix::fs::PermissionsExt;
            let mut perms = fs::metadata(&target)?.permissions();
            perms.set_mode(0o755);
            fs::set_permissions(&target, perms)?;
        }
    }

    Ok(())
}

/// Pulls the digest-pinned OCI image using `oci-client` (no Docker daemon)
/// and extracts its layers into `dest_dir`.
pub fn pull_and_extract_oci(
    env: &DockerAvEnvelope,
    dest_dir: &Path,
) -> Result<(), ToolchainError> {
    let pull_ref = env.pull_reference();
    let reference: Reference = pull_ref
        .parse()
        .map_err(|e| ToolchainError::OciReference(format!("{pull_ref}: {e}")))?;

    let is_local = env.image_ref.starts_with("localhost:") || env.image_ref.starts_with("127.0.0.1:");
    let rt = tokio::runtime::Runtime::new()?;
    rt.block_on(async move {
        let config = ClientConfig {
            protocol: if is_local {
                ClientProtocol::Http
            } else {
                ClientProtocol::Https
            },
            ..Default::default()
        };
        let client = Client::new(config);
        let auth = match (
            std::env::var("PIRTM_REGISTRY_USER"),
            std::env::var("PIRTM_REGISTRY_TOKEN"),
        ) {
            (Ok(user), Ok(token)) => RegistryAuth::Basic(user, token),
            _ => RegistryAuth::Anonymous,
        };

        let accepted_media_types = vec![
            "application/vnd.oci.image.layer.v1.tar+gzip",
            "application/vnd.docker.image.rootfs.diff.tar.gzip",
        ];

        let image_data = client
            .pull(&reference, &auth, accepted_media_types)
            .await
            .map_err(|e| ToolchainError::OciPull(e.to_string()))?;

        for layer in image_data.layers {
            extract_tar_gz_safe(layer.data.as_slice(), dest_dir)?;
        }

        Ok::<(), ToolchainError>(())
    })
}

/// Full fail-closed Milestone 1.5 installation pipeline:
/// 1. Parse `docker.av`
/// 2. Verify `.holo` proof (fail-closed before any network pull)
/// 3. Pull OCI layers by digest pin via `oci-client` and extract safely
pub fn install_from_docker_av(
    docker_av_path: &Path,
    dest_dir: &Path,
) -> Result<(), ToolchainError> {
    let raw = fs::read_to_string(docker_av_path)?;
    let env = DockerAvEnvelope::parse(&raw)?;

    verify_holo_proof(docker_av_path, &env)?;

    if std::env::var("PIRTM_DRY_RUN").as_deref() == Ok("1") {
        println!("[DRY-RUN] Verified .holo and would pull {}", env.pull_reference());
        return Ok(());
    }

    pull_and_extract_oci(&env, dest_dir)
}

#[cfg(test)]
mod tests {
    use super::*;
    use flate2::write::GzEncoder;
    use flate2::Compression;
    use tar::Builder;

    fn build_tar_gz(entries: &[(&str, &[u8])]) -> Vec<u8> {
        let mut buf = Vec::new();
        {
            let gz = GzEncoder::new(&mut buf, Compression::default());
            let mut tar = Builder::new(gz);
            for (path, data) in entries {
                let mut header = tar::Header::new_gnu();
                header.set_size(data.len() as u64);
                header.set_mode(0o755);
                header.set_cksum();
                tar.append_data(&mut header, path, *data).unwrap();
            }
            tar.into_inner().unwrap().finish().unwrap();
        }
        buf
    }

    #[test]
    fn extract_tar_gz_safe_extracts_valid_layer() {
        let dir = tempfile::tempdir().unwrap();
        let tar_gz = build_tar_gz(&[("bin/pirtm-tool", b"#!/bin/sh\necho ok\n")]);
        extract_tar_gz_safe(tar_gz.as_slice(), dir.path()).unwrap();
        assert!(dir.path().join("bin/pirtm-tool").exists());
    }

    #[test]
    fn extract_tar_gz_safe_rejects_path_traversal() {
        let dir = tempfile::tempdir().unwrap();
        let mut buf = Vec::new();
        {
            let gz = GzEncoder::new(&mut buf, Compression::default());
            let mut tar = Builder::new(gz);
            let mut header = tar::Header::new_gnu();
            let data = b"evil";
            header.set_size(data.len() as u64);
            header.set_mode(0o644);
            header.set_cksum();
            // Write raw `../escape` into the tar header to simulate a malicious archive
            let raw_name = b"../escape";
            header.as_old_mut().name[..raw_name.len()].copy_from_slice(raw_name);
            header.set_cksum();
            tar.append(&header, &data[..]).unwrap();
            tar.into_inner().unwrap().finish().unwrap();
        }
        let err = extract_tar_gz_safe(buf.as_slice(), dir.path()).unwrap_err();
        assert!(matches!(err, ToolchainError::PathTraversal(_)));
    }

    #[test]
    fn verify_holo_proof_halts_when_holo_missing() {
        let dir = tempfile::tempdir().unwrap();
        let av_path = dir.path().join("docker.av");
        let env = DockerAvEnvelope {
            schema: "prism/av/1".into(),
            image_ref: "ghcr.io/primemateriacommons/pirtm-toolchain".into(),
            digest: "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef".into(),
            holo_proof: "sha256:fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210".into(),
            crates: vec![],
            xi_license: None,
        };
        let err = verify_holo_proof(&av_path, &env).unwrap_err();
        assert!(matches!(err, ToolchainError::MissingHoloFile(_)));
    }

    #[test]
    fn install_from_docker_av_end_to_end_against_live_http_oci_registry() {
        use std::io::{Read as _, Write as _};
        use std::net::TcpListener;

        let tar_gz = build_tar_gz(&[("bin/pirtm-toolchain", b"#!/bin/sh\necho sovereign\n")]);
        let mut layer_hasher = Sha256::new();
        layer_hasher.update(&tar_gz);
        let layer_digest = format!("sha256:{:x}", layer_hasher.finalize());

        let manifest = format!(
            r#"{{
                "schemaVersion": 2,
                "mediaType": "application/vnd.oci.image.manifest.v1+json",
                "config": {{
                    "mediaType": "application/vnd.oci.image.config.v1+json",
                    "digest": "{layer_digest}",
                    "size": {}
                }},
                "layers": [
                    {{
                        "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
                        "digest": "{layer_digest}",
                        "size": {}
                    }}
                ]
            }}"#,
            tar_gz.len(),
            tar_gz.len()
        );
        let mut man_hasher = Sha256::new();
        man_hasher.update(manifest.as_bytes());
        let manifest_digest = format!("sha256:{:x}", man_hasher.finalize());

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();

        let tar_gz_srv = tar_gz.clone();
        let manifest_srv = manifest.clone();
        let handle = std::thread::spawn(move || {
            for _ in 0..16 {
                let Ok((mut stream, _)) = listener.accept() else {
                    break;
                };
                let mut buf = [0u8; 2048];
                let n = stream.read(&mut buf).unwrap_or(0);
                let req = String::from_utf8_lossy(&buf[..n]);
                let first_line = req.lines().next().unwrap_or("");
                if first_line.contains("/manifests/") {
                    let resp = format!(
                        "HTTP/1.1 200 OK\r\nContent-Type: application/vnd.oci.image.manifest.v1+json\r\nContent-Length: {}\r\nDocker-Content-Digest: {}\r\nConnection: close\r\n\r\n{}",
                        manifest_srv.len(),
                        manifest_digest,
                        manifest_srv
                    );
                    let _ = stream.write_all(resp.as_bytes());
                } else if first_line.contains("/blobs/") {
                    let header = format!(
                        "HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                        tar_gz_srv.len()
                    );
                    let _ = stream.write_all(header.as_bytes());
                    let _ = stream.write_all(&tar_gz_srv);
                } else {
                    let _ = stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                }
            }
        });

        let dir = tempfile::tempdir().unwrap();
        let holo_bytes = b"stub-holo-proof";
        let mut holo_hasher = Sha256::new();
        holo_hasher.update(holo_bytes);
        let holo_digest = format!("sha256:{:x}", holo_hasher.finalize());
        fs::write(dir.path().join("docker.holo"), holo_bytes).unwrap();

        let mut man_hasher2 = Sha256::new();
        man_hasher2.update(manifest.as_bytes());
        let man_digest_client = format!("sha256:{:x}", man_hasher2.finalize());

        let av_path = dir.path().join("docker.av");
        let av_json = format!(
            r#"{{
                "schema": "prism/av/1",
                "image_ref": "{addr}/pirtm/toolchain",
                "digest": "{man_digest_client}",
                "holo_proof": "{holo_digest}",
                "crates": ["prime-av-parser", "gate-decide"]
            }}"#
        );
        fs::write(&av_path, av_json).unwrap();

        let dest = dir.path().join("out");
        install_from_docker_av(&av_path, &dest).expect("end-to-end OCI install should succeed");
        assert!(dest.join("bin/pirtm-toolchain").exists());
        drop(handle);
    }
}
