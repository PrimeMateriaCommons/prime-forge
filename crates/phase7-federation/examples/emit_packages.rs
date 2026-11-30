use phase7_federation::fixtures;
use std::fs;
use std::path::Path;

fn main() {
    let out_dir = Path::new("/run/media/multiplic/AGI/prismagi/mount/PRIME/docs/evidence/current-chain/phase-7");
    fs::create_dir_all(out_dir).unwrap();

    let valid = fixtures::valid_package();
    fs::write(
        out_dir.join("current_chain_claimed_package.json"),
        serde_json::to_string_pretty(&valid).unwrap(),
    ).unwrap();

    let witnessed = fixtures::witnessed_package();
    fs::write(
        out_dir.join("second_party_witnessed_package.json"),
        serde_json::to_string_pretty(&witnessed).unwrap(),
    ).unwrap();

    println!("Packages successfully emitted to docs/evidence/current-chain/phase-7/");
}
