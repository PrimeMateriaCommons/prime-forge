use pirtm_mcp::tools;
use serde_json::json;

#[test]
fn composed_residual_union_declared() {
    let tools = tools::list_tools();
    let arr = tools["tools"].as_array().unwrap();
    let t = arr.iter().find(|x| x["name"]=="pirtm_verify_artifact").unwrap();
    assert_eq!(t["composed_from"], json!(["verify","consume","source"]));
    let h = tools::handle_call("pirtm_verify_artifact", &json!({"artifact":"x.holo"})).unwrap();
    let text = h["content"][0]["text"].as_str().unwrap();
    assert!(text.contains("residual_union"));
    assert!(text.contains("NOT_EVALUATED"));
}
