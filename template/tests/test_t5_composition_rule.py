#!/usr/bin/env python3
"""
Acceptance Test Suite for Milestone T5: Named Composition Rule (Precondition P3)
Specification: ADR-NNNN Rev 2 §2.5, Milestone T5 (v0.6.0-t5)

Validates:
1. Associative and Commutative Set Union:
   H(C1 ∪ C2) == H(C2 ∪ C1)
   H((C1 ∪ C2) ∪ C3) == H(C1 ∪ (C2 ∪ C3))
2. Composed root hash is H(C1 ∪ C2), not nested H(H(C1) || H(C2)).
3. Fail-closed cone refusal when composed cone exceeds admitted set.
4. Refusal when an unsupported composition rule is specified.
"""

import os
import sys

TEMPLATE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if TEMPLATE_DIR not in sys.path:
    sys.path.insert(0, TEMPLATE_DIR)

from cone_carrier import (
    compute_cone_root_hash,
    compose_module_cones,
    ConeCarrierRefusal,
    EMPTY_SET_HASH
)

def test_t5_commutativity_and_associativity():
    """Validates commutativity and associativity of set-union composition."""
    m1 = {"module": "Mod1", "axioms": ["propext"]}
    m2 = {"module": "Mod2", "axioms": ["Quot.sound"]}
    m3 = {"module": "Mod3", "axioms": ["Prime.silence_default"]}

    admitted_axioms = {"propext", "Quot.sound", "Prime.silence_default"}
    admitted_hash = compute_cone_root_hash(admitted_axioms)
    resolver = {admitted_hash: admitted_axioms}

    # Commutativity: M1 ∪ M2 == M2 ∪ M1
    comp1 = compose_module_cones([m1, m2], admitted_hash, known_admitted_axiom_sets=resolver)
    comp2 = compose_module_cones([m2, m1], admitted_hash, known_admitted_axiom_sets=resolver)
    assert comp1["composed_cone_hash"] == comp2["composed_cone_hash"]
    assert comp1["composed_axioms"] == ["Quot.sound", "propext"]

    # Associativity: (M1 ∪ M2) ∪ M3 == M1 ∪ (M2 ∪ M3)
    comp_12 = {"module": "Mod12", "axioms": comp1["composed_axioms"]}
    comp_12_3 = compose_module_cones([comp_12, m3], admitted_hash, known_admitted_axiom_sets=resolver)

    comp_23_raw = compose_module_cones([m2, m3], admitted_hash, known_admitted_axiom_sets=resolver)
    comp_23 = {"module": "Mod23", "axioms": comp_23_raw["composed_axioms"]}
    comp_1_23 = compose_module_cones([m1, comp_23], admitted_hash, known_admitted_axiom_sets=resolver)

    assert comp_12_3["composed_cone_hash"] == comp_1_23["composed_cone_hash"]
    assert comp_12_3["composed_axioms"] == ["Prime.silence_default", "Quot.sound", "propext"]
    print("  -> Commutativity and Associativity verified.")

def test_t5_set_union_not_nested_tree_hashing():
    """Validates that H(C1 ∪ C2) is computed over the flat set union."""
    m1 = {"module": "Mod1", "axioms": ["propext"]}
    m2 = {"module": "Mod2", "axioms": ["Quot.sound"]}

    admitted_axioms = {"propext", "Quot.sound"}
    admitted_hash = compute_cone_root_hash(admitted_axioms)
    resolver = {admitted_hash: admitted_axioms}

    comp = compose_module_cones([m1, m2], admitted_hash, known_admitted_axiom_sets=resolver)
    expected_direct_hash = compute_cone_root_hash({"propext", "Quot.sound"})
    assert comp["composed_cone_hash"] == expected_direct_hash
    print("  -> Flat set union hash verified (not tree nested).")

def test_t5_fail_closed_on_exceeding_admitted_cone():
    """Composed cone exceeding admitted root hash raises typed refusal."""
    m1 = {"module": "Mod1", "axioms": ["propext"]}
    m2 = {"module": "Mod2", "axioms": ["Classical.choice"]}

    # Only propext is admitted
    admitted_axioms = {"propext"}
    admitted_hash = compute_cone_root_hash(admitted_axioms)
    resolver = {admitted_hash: admitted_axioms}

    threw = False
    try:
        compose_module_cones([m1, m2], admitted_hash, known_admitted_axiom_sets=resolver)
    except ConeCarrierRefusal as r:
        threw = True
        assert r.code == "T1-REFUSAL-CONE-VIOLATION"
        assert "Classical.choice" in r.details["violating_axioms"]
    assert threw, "Expected refusal on composed cone exceeding admitted set."
    print("  -> Fail-closed refusal verified on composition violation.")

def test_t5_unsupported_composition_rule_refusal():
    """Specifying a non-set_union rule triggers typed refusal."""
    m1 = {"module": "Mod1", "axioms": []}
    threw = False
    try:
        compose_module_cones([m1], EMPTY_SET_HASH, composition_rule="nested_tree")
    except ConeCarrierRefusal as r:
        threw = True
        assert r.code == "T5-REFUSAL-UNSUPPORTED-COMPOSITION-RULE"
    assert threw, "Expected refusal on unsupported composition rule."
    print("  -> Refusal verified on unsupported composition rule.")

if __name__ == "__main__":
    test_t5_commutativity_and_associativity()
    test_t5_set_union_not_nested_tree_hashing()
    test_t5_fail_closed_on_exceeding_admitted_cone()
    test_t5_unsupported_composition_rule_refusal()
    print("All Milestone T5 Composition Rule acceptance tests PASSED.")
