use prime_av_lockfile::*;
use sha2::Digest;

const CURRENT_MANIFEST_HASH: &str =
    "ced56822c9d903538dd01523d781a41ec601c9c2f942a286d8fd3adbcacbb11d"; // matches reference lockfiles

#[test]
fn pre_build_lockfile_validates() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.lock/positive/pre-build.lock"
    );
    let result = validate_av_lock(input, CURRENT_MANIFEST_HASH);
    assert!(result.is_ok(), "pre-build should validate: {:?}", result.err());
    let v = result.unwrap();
    assert_eq!(v.state, LockfileState::PreBuild);
    assert!(!v.attestation_present);
}

#[test]
fn post_build_lockfile_validates() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.lock/positive/post-build.lock"
    );
    let result = validate_av_lock(input, CURRENT_MANIFEST_HASH);
    assert!(result.is_ok(), "post-build should validate: {:?}", result.err());
    let v = result.unwrap();
    assert_eq!(v.state, LockfileState::PostBuild);
    assert!(v.attestation_present);
}

#[test]
fn pre_build_with_attestation_is_malformed() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.lock/negative/pre-build-with-attestation.lock"
    );
    let err = validate_av_lock(input, CURRENT_MANIFEST_HASH).unwrap_err();
    assert!(
        err.is_malformed(),
        "pre-build with attestation should be Malformed: {:?}",
        err
    );
}

#[test]
fn post_build_without_attestation_is_malformed() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.lock/negative/post-build-without-attestation.lock"
    );
    let err = validate_av_lock(input, CURRENT_MANIFEST_HASH).unwrap_err();
    assert!(
        err.is_malformed(),
        "post-build without attestation should be Malformed: {:?}",
        err
    );
}

#[test]
fn stale_manifest_hash_is_stale_not_malformed() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.lock/negative/stale-manifest.lock"
    );
    let result = validate_av_lock(input, CURRENT_MANIFEST_HASH);
    assert!(
        result.is_ok(),
        "stale manifest should return Stale verdict, not error: {:?}",
        result.err()
    );
    let v = result.unwrap();
    assert_eq!(v.state, LockfileState::Stale);
    assert!(v.attestation_present);
}

#[test]
fn origin_hash_is_content_hash_of_av_bytes() {
    // attestation.content_hash is the origin hash per ADR-0040:
    //   origin = SHA-256 of .av content bytes (the transport record's payload address)
    //   holo_hash = pinned .holo proof hash
    // Two-layer pin: origin + holo.
    let av_content = b"av content bytes";
    let mut hasher = sha2::Sha256::new();
    hasher.update(av_content);
    let origin_hash = format!("{:x}", hasher.finalize());

    let lock_content = format!(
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
    "manifest_hash": "ced56822c9d903538dd01523d781a41ec601c9c2f942a286d8fd3adbcacbb11d"
  }},
  "attestation": {{
    "content_hash": "{}",
    "holo_hash": "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
  }}
}}"#,
        origin_hash
    );
    let result = validate_av_lock(&lock_content, CURRENT_MANIFEST_HASH);
    assert!(
        result.is_ok(),
        "lockfile with origin hash matching .av content hash should validate: {:?}",
        result.err()
    );
    let v = result.unwrap();
    assert_eq!(v.state, LockfileState::PostBuild);
    assert!(v.attestation_present);
}
