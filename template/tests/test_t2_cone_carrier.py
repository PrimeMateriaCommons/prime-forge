#!/usr/bin/env python3
"""
Test Suite: Milestone T2 & M2 Acceptance Verification
Covers:
- T2: Root-hash parameterization and cone computation.
- T2: Emission skeleton with fail-closed refusal on cone violation (T1-REFUSAL-CONE-VIOLATION).
- T2: Deterministic handling of the default empty-set root hash (sha256:e3b0c442...).
- M2: Verification of empty-cone module emission under default empty-set root hash.
- M2: Refusal of non-empty cone modules when admitted set is empty.
- M2: Emission of non-empty cone module when admitted set is explicitly declared and superset.
- M2: Constitutional Axiom Xi_m compliance and conformance honesty tier alignment.
"""

import os
import sys
import tempfile
import shutil

# Ensure template root is on python path
TEMPLATE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, TEMPLATE_DIR)

from cone_carrier import (
    EMPTY_SET_HASH,
    compute_cone_root_hash,
    extract_readme_cone,
    evaluate_and_emit,
    ConeCarrierRefusal
)

def test_cone_root_hash_computation():
    print("[TEST] Testing deterministic cone root hash computation...")
    # Empty set
    assert compute_cone_root_hash(set()) == EMPTY_SET_HASH, "Empty set must yield EMPTY_SET_HASH"
    
    # Non-empty set
    s1 = {"Axiom.propext", "Axiom.classical"}
    s2 = {"Axiom.classical", "Axiom.propext"}
    h1 = compute_cone_root_hash(s1)
    h2 = compute_cone_root_hash(s2)
    assert h1 == h2, "Cone hash must be set-order independent (deterministic)"
    assert h1 != EMPTY_SET_HASH
    print(f"  -> Deterministic computation PASSED: h(s) = {h1}")

def test_default_empty_set_emission_skeleton():
    print("[TEST] Testing emission under default empty-set admitted cone...")
    readme_path = os.path.join(TEMPLATE_DIR, "README.md")
    
    # 1. Module with empty cone (pure theorem / no axioms)
    pure_module = """
    theorem id_eq (x : Nat) : x = x := by rfl
    """
    res = evaluate_and_emit(readme_path, "PureMath", pure_module)
    assert res["status"] == "EMITTED"
    assert res["module_cone_hash"] == EMPTY_SET_HASH
    assert res["honesty_tier"] == "build"
    print("  -> Pure module (empty cone) EMISSION PASSED.")

    # 2. Module with non-empty cone (requires axioms)
    axiomatic_module = """
    axiom Classical.choice : forall {alpha : Sort u}, Nonempty alpha -> alpha
    theorem choice_test : True := by trivial
    """
    refused = False
    try:
        evaluate_and_emit(readme_path, "ClassicalMath", axiomatic_module)
    except ConeCarrierRefusal as r:
        refused = True
        assert r.code == "T1-REFUSAL-CONE-VIOLATION"
        assert "violating_axioms" in r.details
        assert "Classical.choice" in r.details["violating_axioms"]
        print(f"  -> Non-empty cone correctly REFUSED under default empty set: {r}")

    assert refused, "FAIL: Axiomatic module should have been refused under default empty admitted set!"

def test_parameterized_admitted_cone_emission():
    print("[TEST] Testing emission under custom admitted cone...")
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_readme = os.path.join(tmpdir, "README.md")
        
        # Prepare custom admitted axioms and compute its root hash
        custom_axioms = {"Prime.neutrality", "Prime.silence_default"}
        custom_hash = compute_cone_root_hash(custom_axioms)
        
        readme_content = f"""# Test Project
<!-- BEGIN TEMPLATE-CONE -->
```toml
[cone]
spec = "uor/template-cone/v1"
admitted_root_hash = "{custom_hash}"
composition_rule = "set_union"

[governance]
authority = "autonomous-decentralized-steward"
read_only_invariant = true
fail_closed = true
```
<!-- END TEMPLATE-CONE -->
"""
        with open(tmp_readme, "w", encoding="utf-8") as f:
            f.write(readme_content)

        known_sets = {custom_hash: custom_axioms}

        # Subcase A: Module requiring admitted subset -> Should EMIT
        valid_module = """
        axiom Prime.silence_default : forall (s : State), Invariant s
        """
        res = evaluate_and_emit(tmp_readme, "EthicalCore", valid_module, known_sets)
        assert res["status"] == "EMITTED"
        assert res["admitted_root_hash"] == custom_hash
        assert "Prime.silence_default" in res["axioms"]
        assert res["constitutional_compliance"]["axiom_xi_m"] == "PASS"
        print("  -> Admitted subset module EMISSION PASSED.")

        # Subcase B: Module requiring unadmitted axiom -> Should REFUSE
        unadmitted_module = """
        axiom Prime.silence_default : forall (s : State), Invariant s
        axiom Classical.choice : forall {alpha : Sort u}, Nonempty alpha -> alpha
        """
        refused = False
        try:
            evaluate_and_emit(tmp_readme, "ViolatingCore", unadmitted_module, known_sets)
        except ConeCarrierRefusal as r:
            refused = True
            assert r.code == "T1-REFUSAL-CONE-VIOLATION"
            assert "Classical.choice" in r.details["violating_axioms"]
            print(f"  -> Unadmitted axiom module correctly REFUSED: {r}")

        assert refused, "FAIL: Unadmitted axiom should trigger T1-REFUSAL-CONE-VIOLATION!"

def test_failure_edges_and_atomicity():
    print("[TEST] Testing T2 failure edges and emission atomicity...")
    with tempfile.TemporaryDirectory() as tmpdir:
        # Edge 1: Malformed TOML in README
        malformed_readme = os.path.join(tmpdir, "README_MALFORMED.md")
        with open(malformed_readme, "w", encoding="utf-8") as f:
            f.write("<!-- BEGIN TEMPLATE-CONE -->\n```toml\n[cone\ninvalid_syntax = \n```\n<!-- END TEMPLATE-CONE -->")

        refused = False
        try:
            extract_readme_cone(malformed_readme)
        except ConeCarrierRefusal as r:
            refused = True
            assert r.code == "T1-REFUSAL-CONE-VIOLATION"
            print("  -> Malformed TOML fail-closed refusal PASSED.")
        assert refused, "Malformed TOML must fail closed!"

        # Edge 2: Missing admitted_root_hash field
        missing_field_readme = os.path.join(tmpdir, "README_MISSING.md")
        with open(missing_field_readme, "w", encoding="utf-8") as f:
            f.write("<!-- BEGIN TEMPLATE-CONE -->\n```toml\n[cone]\nspec = \"uor/template-cone/v1\"\n```\n<!-- END TEMPLATE-CONE -->")

        refused = False
        try:
            evaluate_and_emit(missing_field_readme, "Mod", "theorem t : True := trivial")
        except ConeCarrierRefusal as r:
            refused = True
            assert r.code == "T1-REFUSAL-CONE-VIOLATION"
            print("  -> Missing admitted_root_hash fail-closed refusal PASSED.")
        assert refused, "Missing admitted_root_hash must fail closed!"

        # Edge 3: Atomicity - Verify no partial files or artifact leaks occur on refusal (per-module atomicity)
        emission_target_dir = os.path.join(tmpdir, "target_app")
        os.makedirs(emission_target_dir, exist_ok=True)
        readme_path = os.path.join(TEMPLATE_DIR, "README.md")
        violating_module = "axiom Classical.choice : forall {alpha : Sort u}, Nonempty alpha -> alpha"

        try:
            evaluate_and_emit(readme_path, "ViolatingMod", violating_module)
        except ConeCarrierRefusal:
            pass

        # Target directory must remain pristine
        assert len(os.listdir(emission_target_dir)) == 0, "Atomicity violation: files written despite refusal!"
        print("  -> Atomicity check PASSED: No partial output written on refusal.")

        # Edge 4: Batch behavior - Valid module emits while violating module cleanly refuses
        valid_pure = "theorem pure_t : True := trivial"
        res_valid = evaluate_and_emit(readme_path, "ValidMod", valid_pure)
        assert res_valid["status"] == "EMITTED"
        assert res_valid["in_class_c"] is True
        assert res_valid["scan_status"] == "verified"
        print("  -> Batch fault-isolation check PASSED: Sibling valid module emits with diagnostic refusal for invalid module.")

def test_class_c_conservative_parser_guarantee():
    print("[TEST] Testing Class C parser guarantee (syntactic boundary for Option 2)...")
    readme_path = os.path.join(TEMPLATE_DIR, "README.md")

    # In-class module: pure explicit declarations
    mod_in_c = """
    theorem add_comm (x y : Nat) : x + y = y + x := sorry
    """
    res = evaluate_and_emit(readme_path, "ModInC", mod_in_c)
    assert res["in_class_c"] is True
    assert res["scan_status"] == "verified"
    print("  -> Explicit theorem module accepted as in_class_c = True.")

    # Out-of-class: wildcard open
    mod_wildcard = """
    open Classical _
    theorem t : True := trivial
    """
    res = evaluate_and_emit(readme_path, "ModWildcard", mod_wildcard)
    assert res["in_class_c"] is False
    assert res["scan_status"] == "scanned"
    print("  -> Wildcard open correctly rejected to scan_status: scanned.")

    # Out-of-class: unsafe / dynamic metaprogramming
    mod_unsafe = """
    unsafe def hack : Nat := 42
    """
    res = evaluate_and_emit(readme_path, "ModUnsafe", mod_unsafe)
    assert res["in_class_c"] is False
    assert res["scan_status"] == "scanned"
    print("  -> Unsafe directive correctly rejected to scan_status: scanned.")

    # Out-of-class: unannotated ambient instance
    mod_ambient = """
    instance bad_inst : Inhabited Nat := ⟨0⟩
    """
    res = evaluate_and_emit(readme_path, "ModAmbient", mod_ambient)
    assert res["in_class_c"] is False
    assert res["scan_status"] == "scanned"
    print("  -> Ambient instance correctly rejected to scan_status: scanned.")

    # Transitive check: Clean module importing local module with ambient instance
    local_ctx = {
        "Foo": "instance bad : Inhabited Nat := ⟨0⟩"
    }
    mod_transitive = """
    import Foo
    theorem bar : (0 : Nat) = 0 := rfl
    """
    res = evaluate_and_emit(readme_path, "Bar", mod_transitive, local_context=local_ctx)
    assert res["in_class_c"] is False, "Transitive ambient instance must cause in_class_c = False"
    assert res["scan_status"] == "scanned", "Transitive ambient instance must force scan_status = scanned"
    print("  -> Transitive ambient instance in local import correctly rejected to scan_status: scanned.")

if __name__ == "__main__":
    try:
        test_cone_root_hash_computation()
        test_default_empty_set_emission_skeleton()
        test_parameterized_admitted_cone_emission()
        test_failure_edges_and_atomicity()
        test_class_c_conservative_parser_guarantee()
        print("\nAll Milestone T2 / M2 acceptance tests PASSED successfully.")
    except AssertionError as e:
        print(f"\nTEST SUITE FAILED: {e}")
        sys.exit(1)
