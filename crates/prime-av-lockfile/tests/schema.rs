use prime_av_lockfile::*;

const CURRENT_MANIFEST_HASH: &str =
    "ced56822c9d903538dd01523d781a41ec601c9c2f942a286d8fd3adbcacbb11d";

#[test]
fn valid_av_toml_passes_schema() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.toml/positive/reference.toml"
    );
    let result = validate_av_toml(input);
    assert!(result.is_ok(), "valid av.toml should pass: {:?}", result.err());
}

#[test]
fn av_toml_missing_content_fails() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.toml/negative/missing-content.toml"
    );
    let err = validate_av_toml(input).unwrap_err();
    assert!(
        matches!(err, AvLockfileError::SchemaValidation { .. }),
        "missing content should be SchemaValidation: {:?}",
        err
    );
}

#[test]
fn av_toml_missing_cone_fails() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.toml/negative/missing-cone.toml"
    );
    let err = validate_av_toml(input).unwrap_err();
    assert!(
        matches!(err, AvLockfileError::SchemaValidation { .. }),
        "missing cone should be SchemaValidation: {:?}",
        err
    );
}

#[test]
fn av_toml_missing_admitted_fails() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.toml/negative/missing-admitted.toml"
    );
    let err = validate_av_toml(input).unwrap_err();
    assert!(
        matches!(err, AvLockfileError::SchemaValidation { .. }),
        "missing admitted should be SchemaValidation: {:?}",
        err
    );
}

#[test]
fn av_toml_unknown_field_fails() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.toml/negative/unknown-field.toml"
    );
    let err = validate_av_toml(input).unwrap_err();
    assert!(
        matches!(err, AvLockfileError::SchemaValidation { .. }),
        "unknown field should be SchemaValidation: {:?}",
        err
    );
}
#[test]
fn av_toml_missing_origin_fails() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.toml/negative/missing-origin.toml"
    );
    let err = validate_av_toml(input).unwrap_err();
    assert!(
        matches!(err, AvLockfileError::SchemaValidation { .. }),
        "missing origin should be SchemaValidation: {:?}",
        err
    );
}

#[test]
fn av_toml_missing_destination_fails() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.toml/negative/missing-destination.toml"
    );
    let err = validate_av_toml(input).unwrap_err();
    assert!(
        matches!(err, AvLockfileError::SchemaValidation { .. }),
        "missing destination should be SchemaValidation: {:?}",
        err
    );
}

#[test]
fn av_toml_invalid_origin_hash_fails() {
    let input = "[content]\nname = \"example-content\"\nversion = \"1.0.0\"\nsource = \"example.pirtm\"\norigin = \"not-a-hash\"\ndestination = \"arch-vector://example-content/1.0.0\"\n\n[cone]\nadmitted = [\"Quot.sound\", \"propext\"]\n\n[governance]\nowner = \"governance/owner-manifest.json\"\nreview_procedure = \"G1-INDEPENDENT-DDC-TRIANGULATION-AUDIT-v1\"\n\n[build]\ntoolchain = \"pirtm-toolchain-v1\"\nlockfile = \"av.lock\"\n";
    let err = validate_av_toml(input).unwrap_err();
    assert!(
        matches!(err, AvLockfileError::SchemaValidation { .. }),
        "invalid origin hash should be SchemaValidation: {:?}",
        err
    );
}

#[test]
fn valid_pre_build_lock_passes_schema() {
    let input = include_str!(
        "../../../docs/adr/artifact-family/corpus/av.lock/positive/pre-build.lock"
    );
    let result = validate_av_lock(input, CURRENT_MANIFEST_HASH);
    assert!(result.is_ok(), "valid pre-build lock should pass: {:?}", result.err());
}
