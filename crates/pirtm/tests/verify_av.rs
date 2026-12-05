use pirtm::verify::{verify_av, VerifyVerdict};
use std::fs;
use std::path::Path;
use sha2::Digest;

fn sha256_hex(path: &Path) -> String {
    let bytes = fs::read(path).expect("read file");
    let mut hasher = sha2::Sha256::new();
    hasher.update(&bytes);
    format!("{:x}", hasher.finalize())
}

fn make_lock_file(dir: &tempfile::TempDir, content_hash: &str, holo_hash: &str) -> std::path::PathBuf {
    let path = dir.path().join("av.lock");
    let content = format!(
        r#"{{
  "lock": {{
    "state": "post-build",
    "lockfile_version": 2
  }},
  "content": {{
    "name": "test",
    "version": "1.0.0",
    "source": "test.pirtm"
  }},
  "source": {{
    "manifest_hash": "0000000000000000000000000000000000000000000000000000000000000000"
  }},
  "attestation": {{
    "content_hash": "{}",
    "holo_hash": "{}"
  }}
}}"#,
        content_hash, holo_hash
    );
    fs::write(&path, content).expect("write lock file");
    path
}

#[test]
fn valid_av_and_holo_returns_witnessed() {
    let dir = tempfile::TempDir::new().unwrap();
    let av_path = dir.path().join("test.av");
    let holo_path = dir.path().join("test.holo");
    fs::write(&av_path, "av content bytes").expect("write av");
    fs::write(&holo_path, "holo proof bytes").expect("write holo");

    let av_hash = sha256_hex(&av_path);
    let holo_hash = sha256_hex(&holo_path);
    let lock_path = make_lock_file(&dir, &av_hash, &holo_hash);

    let verdict = verify_av(&av_path, &holo_path, &lock_path);
    assert_eq!(verdict, VerifyVerdict::Witnessed);
}

#[test]
fn content_hash_mismatch_returns_malformed() {
    let dir = tempfile::TempDir::new().unwrap();
    let av_path = dir.path().join("test.av");
    let holo_path = dir.path().join("test.holo");
    fs::write(&av_path, "av content bytes").expect("write av");
    fs::write(&holo_path, "holo proof bytes").expect("write holo");

    let lock_path = make_lock_file(
        &dir,
        "0000000000000000000000000000000000000000000000000000000000000000",
        &sha256_hex(&holo_path),
    );

    let verdict = verify_av(&av_path, &holo_path, &lock_path);
    assert_eq!(verdict, VerifyVerdict::Malformed);
}

#[test]
fn holo_hash_mismatch_returns_malformed() {
    let dir = tempfile::TempDir::new().unwrap();
    let av_path = dir.path().join("test.av");
    let holo_path = dir.path().join("test.holo");
    fs::write(&av_path, "av content bytes").expect("write av");
    fs::write(&holo_path, "holo proof bytes").expect("write holo");

    let lock_path = make_lock_file(
        &dir,
        &sha256_hex(&av_path),
        "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff",
    );

    let verdict = verify_av(&av_path, &holo_path, &lock_path);
    assert_eq!(verdict, VerifyVerdict::Malformed);
}

#[test]
fn missing_av_returns_absent() {
    let dir = tempfile::TempDir::new().unwrap();
    let holo_path = dir.path().join("test.holo");
    fs::write(&holo_path, "holo proof bytes").expect("write holo");
    let lock_path = make_lock_file(&dir, "aaaa", "bbbb");

    let verdict = verify_av(
        Path::new("/nonexistent/av.av"),
        &holo_path,
        &lock_path,
    );
    assert_eq!(verdict, VerifyVerdict::Absent);
}

#[test]
fn missing_holo_returns_absent() {
    let dir = tempfile::TempDir::new().unwrap();
    let av_path = dir.path().join("test.av");
    fs::write(&av_path, "av content bytes").expect("write av");
    let lock_path = make_lock_file(&dir, "aaaa", "bbbb");

    let verdict = verify_av(
        &av_path,
        Path::new("/nonexistent/holo.holo"),
        &lock_path,
    );
    assert_eq!(verdict, VerifyVerdict::Absent);
}

#[test]
fn missing_lock_returns_malformed() {
    let dir = tempfile::TempDir::new().unwrap();
    let av_path = dir.path().join("test.av");
    let holo_path = dir.path().join("test.holo");
    fs::write(&av_path, "av content bytes").expect("write av");
    fs::write(&holo_path, "holo proof bytes").expect("write holo");

    let verdict = verify_av(
        &av_path,
        &holo_path,
        Path::new("/nonexistent/av.lock"),
    );
    assert_eq!(verdict, VerifyVerdict::Malformed);
}
