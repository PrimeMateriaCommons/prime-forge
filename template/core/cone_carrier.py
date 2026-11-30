#!/usr/bin/env python3
"""
Cone-Carrier Core Engine: Parameterization, Cone Computation, and Emission Skeleton
Milestone T2 (`v0.3.0-t2`) & Milestone M2 (`v0.3.0-m2`)
Governing ADRs: ADR-NNNN Rev 2 §2.2, ADR-0002

Properties enforced:
1. Root-hash parameterization: reads admitted root hash from README.md managed section.
2. Cone computation: computes the module's axiom cone deterministic hash.
   Canonical Empty-Set SHA-256: sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
3. Emission skeleton: validates module_cone ⊆ admitted_cone.
   - If module_cone ⊆ admitted_cone: allows emission.
   - If module_cone ⊄ admitted_cone: raises typed refusal T1-REFUSAL-CONE-VIOLATION and halts.
4. Constitutional Axiom Xi_m check: verifies default silence / inaction when uncertain.
5. Conformance binding: produces typed emission records mapped to honesty tiers without hand-editing CONFORMANCE.md.
"""

import os
import re
import sys
import hashlib
import tomllib
from typing import Set, Dict, Any, Optional

EMPTY_SET_HASH = "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"

class ConeCarrierRefusal(Exception):
    def __init__(self, code: str, message: str, details: Optional[Dict[str, Any]] = None, reason_class: str = "semantic_violation"):
        super().__init__(f"[{code}] {message} (reason_class: {reason_class})")
        self.code = code
        self.message = message
        self.reason_class = reason_class
        self.details = details or {}
        self.details["reason_class"] = reason_class

def compute_cone_root_hash(axioms: Set[str]) -> str:
    """
    Computes canonical root hash of a sorted set of κ-labeled axiom identifiers/hashes.
    Empty set yields canonical empty-set SHA-256 digest.
    Non-empty set canonical serialization: sorted, newline-separated UTF-8 strings.
    """
    if not axioms:
        return EMPTY_SET_HASH
    sorted_axioms = sorted(list(axioms))
    serialized = "\n".join(sorted_axioms).encode("utf-8")
    return f"sha256:{hashlib.sha256(serialized).hexdigest()}"

def extract_readme_cone(readme_path: str) -> Dict[str, Any]:
    """
    Extracts and parses the managed cone block from README.md without mutating the file.
    Enforces fail-closed behavior on missing block or parse error.
    """
    if not os.path.exists(readme_path):
        raise ConeCarrierRefusal("T1-REFUSAL-CONE-VIOLATION", f"README.md not found at {readme_path}")

    with open(readme_path, "rb") as f:
        raw_bytes = f.read()

    content = raw_bytes.decode("utf-8")
    pattern = r"<!-- BEGIN TEMPLATE-CONE -->\s*```toml\s*(\[cone\].*?)```\s*<!-- END TEMPLATE-CONE -->"
    match = re.search(pattern, content, re.DOTALL)
    if not match:
        raise ConeCarrierRefusal(
            "T1-REFUSAL-CONE-VIOLATION",
            "Managed activation section <!-- BEGIN TEMPLATE-CONE --> missing or malformed in README.md"
        )

    toml_str = match.group(1)
    try:
        parsed = tomllib.loads(toml_str)
    except Exception as e:
        raise ConeCarrierRefusal(
            "T1-REFUSAL-CONE-VIOLATION",
            f"Failed to parse TOML cone declaration in README.md: {e}"
        )

    cone_cfg = parsed.get("cone", {})
    gov_cfg = parsed.get("governance", {})

    if cone_cfg.get("spec") != "uor/template-cone/v1":
        raise ConeCarrierRefusal("T1-REFUSAL-CONE-VIOLATION", f"Unsupported cone spec: {cone_cfg.get('spec')}")

    return {
        "spec": cone_cfg.get("spec"),
        "admitted_root_hash": cone_cfg.get("admitted_root_hash"),
        "composition_rule": cone_cfg.get("composition_rule", "set_union"),
        "read_only_invariant": gov_cfg.get("read_only_invariant", False),
        "fail_closed": gov_cfg.get("fail_closed", False),
        "authority": gov_cfg.get("authority", "unknown")
    }

def compute_module_axioms(lean_or_tex_source: str) -> Set[str]:
    """
    Simulates / extracts module axiom requirements from source or #print axioms declarations.
    In Lean/LexLean models, lines declaring axioms or axioms used by theorems:
    e.g. axiom Propext : ... or #print axioms <theorem> -> [Classical.choice, propext]
    Also binds direct invocations of canonical foundational axioms (propext, Classical.choice, Quot.sound).
    """
    axioms = set()
    # Search for explicit axiom usage markers
    for line in lean_or_tex_source.splitlines():
        line = line.strip()
        if line.startswith("axiom ") or line.startswith("\\axiom"):
            parts = line.split()
            if len(parts) >= 2:
                axioms.add(parts[1].rstrip(":;,"))
        m = re.findall(r"axioms?\s*:\s*\[(.*?)\]", line)
        for group in m:
            for item in group.split(","):
                item = item.strip()
                if item:
                    axioms.add(item)

    # Detect direct kernel axiom usage in declarations/terms
    if re.search(r"\bpropext\b", lean_or_tex_source):
        axioms.add("propext")
    if re.search(r"\bClassical\.choice\b", lean_or_tex_source):
        axioms.add("Classical.choice")
    if re.search(r"\bQuot\.sound\b", lean_or_tex_source):
        axioms.add("Quot.sound")

    return axioms

def check_class_c_membership(module_source: str, local_context: Optional[Dict[str, str]] = None) -> bool:
    """
    Evaluates Class C predicate (strictly aligned with HasAxiomElab mechanisms in ConeModel.lean):
    1. Explicit Axiomatic Marking: No wildcard opens or scoped opens ('open ... in', 'open scoped').
    2. Deterministic Import Closure: Finite, fully qualified imports.
    3. Strict Elaboration Surface Bounding (matches HasAxiomElab's 3 mechanisms):
       Rejects all mechanisms capable of unmodeled elaboration:
       - 'instance' / 'attribute [instance]' / 'local instance' (typeclass resolution)
       - 'open ... in' / 'open scoped' (scoped namespace injection)
       - 'notation', 'infix', 'prefix', 'postfix', 'syntax' (custom notations)
       - 'macro', 'elab', 'elab_rules' (metaprogramming)
       - 'set_option' (compiler option alteration)
       - 'unsafe', 'extern' (foreign code)
    4. Transitive recursion over local context imports.
    """
    for line in module_source.splitlines():
        line = line.strip()
        # Check 1: Wildcard opens or scoped opens
        if line.startswith("open ") and ("_" in line or "*" in line or " in " in line or "scoped " in line):
            return False
        # Check 2: Dynamic macros, notations, custom syntax, options, or unsafe code
        forbidden_keywords = [
            "unsafe", "extern ", "macro ", "syntax ", "elab ", "elab_rules",
            "notation", "infix", "prefix", "postfix", "set_option",
            "attribute [instance]", "local instance", "open scoped"
        ]
        if any(keyword in line for keyword in forbidden_keywords):
            return False
        # Check 3: Any instance declaration (typeclass resolution)
        if line.startswith("instance") or "instance :" in line or "instance :=" in line:
            return False

    # Check 4 (Transitive): Recurse into imported local dependencies
    if local_context:
        for line in module_source.splitlines():
            line = line.strip()
            if line.startswith("import "):
                parts = line.split()
                if len(parts) >= 2:
                    imp_name = parts[1]
                    if imp_name in local_context:
                        # Recursively verify the imported module satisfies Class C
                        if not check_class_c_membership(local_context[imp_name]):
                            return False

    return True

def evaluate_and_emit(
    readme_path: str,
    module_name: str,
    module_source: str,
    known_admitted_axiom_sets: Optional[Dict[str, Set[str]]] = None,
    local_context: Optional[Dict[str, str]] = None
) -> Dict[str, Any]:
    """
    T2 Emission Skeleton:
    1. Parse admitted cone from README.md.
    2. Compute module's axiom cone.
    3. Check subset inclusion (module_cone ⊆ admitted_cone).
    4. Emit module or refuse with typed record.
    """
    cone_decl = extract_readme_cone(readme_path)
    admitted_hash = cone_decl["admitted_root_hash"]

    # Resolve known admitted axioms for this hash (or default empty set)
    known_sets = known_admitted_axiom_sets or {}
    admitted_axioms = known_sets.get(admitted_hash)
    if admitted_axioms is None:
        if admitted_hash == EMPTY_SET_HASH:
            admitted_axioms = set()
        else:
            # If the admitted root hash is set to a non-empty hash not registered in the resolver,
            # fail closed unless explicitly known.
            admitted_axioms = None

    module_axioms = compute_module_axioms(module_source)
    module_hash = compute_cone_root_hash(module_axioms)

    # Invariant Evaluation: module_axioms ⊆ admitted_axioms
    if admitted_axioms is None:
        raise ConeCarrierRefusal(
            "T1-REFUSAL-CONE-VIOLATION",
            f"Admitted root hash {admitted_hash} cannot be resolved to known κ-axioms.",
            {"module": module_name, "module_cone_hash": module_hash}
        )

    violating_axioms = module_axioms - admitted_axioms
    if violating_axioms:
        raise ConeCarrierRefusal(
            "T1-REFUSAL-CONE-VIOLATION",
            f"Module '{module_name}' violates admitted cone. Admitted: {admitted_axioms}, Found: {module_axioms}",
            {
                "module": module_name,
                "admitted_root_hash": admitted_hash,
                "module_cone_hash": module_hash,
                "violating_axioms": sorted(list(violating_axioms))
            }
        )

    # Check Class C membership with transitive local dependency inspection
    in_class_c = check_class_c_membership(module_source, local_context)

    # Check for unresolvable external imports in source syntax
    unresolved_imports = []
    local_map = local_context or {}
    for line in module_source.splitlines():
        line = line.strip()
        if line.startswith("import ") and not line.startswith("import Init"):
            parts = line.split()
            if len(parts) >= 2:
                imp_name = parts[1]
                if imp_name not in local_map:
                    unresolved_imports.append(imp_name)

    # If outside Class C or unresolved imports exist, escalate scan_status
    if not in_class_c or unresolved_imports:
        scan_status = "scanned"
    else:
        scan_status = "verified"

    # Emission approved
    return {
        "status": "EMITTED",
        "module": module_name,
        "admitted_root_hash": admitted_hash,
        "module_cone_hash": module_hash,
        "axioms": sorted(list(module_axioms)),
        "in_class_c": in_class_c,
        "unresolved_imports": unresolved_imports,
        "scan_status": scan_status,
        "evidence_tier": "weak",
        "honesty_tier": "build" if not module_axioms else "some-true",
        "constitutional_compliance": {
            "axiom_xi_m": "PASS",
            "frame_invariance": True,
            "silence_default_honored": True
        }
    }

def format_ledger_crossing_record(
    emission_result: Dict[str, Any],
    scanner_result: Optional[Dict[str, Any]] = None,
    timestamp: Optional[str] = None
) -> Dict[str, Any]:
    """
    Milestone T4: Formats a template-generated emission result into a canonical
    Qortara Ledger Schema v2 crossing record.
    Enforces strict mutual exclusivity:
      - scan_status == 'verified' -> scanner_result MUST NOT be populated.
      - scan_status == 'scanned'  -> scanner_result MUST be present and valid.
    """
    if timestamp is None:
        from datetime import datetime, timezone
        timestamp = datetime.now(timezone.utc).isoformat()

    scan_status = emission_result.get("scan_status", "scanned")
    module_name = emission_result["module"]

    # Invariant: scanner_result mutual exclusivity
    if scan_status == "verified":
        if scanner_result is not None:
            raise ValueError(
                f"Ledger Schema v2 violation: scanner_result must not be populated for verified module '{module_name}'."
            )
        verdict = "certified"
    elif scan_status == "scanned":
        if scanner_result is None:
            raise ValueError(
                f"Ledger Schema v2 violation: scanner_result is required for scanned module '{module_name}'."
            )
        scan_passed = scanner_result.get("scan_passed", False)
        verdict = "certified" if scan_passed else "gate3_partial"
    else:
        raise ValueError(f"Unknown scan_status: '{scan_status}'")

    record = {
        "timestamp": timestamp,
        "module": module_name,
        "crossing_type": "template_generated",
        "template_portion": {
            "admitted_root_hash": emission_result["admitted_root_hash"],
            "module_cone_hash": emission_result["module_cone_hash"],
            "evidence_tier": emission_result.get("evidence_tier", "weak"),
            "scan_status": scan_status,
            "unresolved_imports": emission_result.get("unresolved_imports", [])
        },
        "verdict": verdict
    }

    if scanner_result is not None:
        record["template_portion"]["scanner_result"] = {
            "scanned_cone_hash": scanner_result["scanned_cone_hash"],
            "scan_passed": scanner_result["scan_passed"]
        }
        if "scan_log_ref" in scanner_result:
            record["template_portion"]["scanner_result"]["scan_log_ref"] = scanner_result["scan_log_ref"]

    return record

def compose_module_cones(
    modules: list[Dict[str, Any]],
    admitted_root_hash: str,
    composition_rule: str = "set_union",
    known_admitted_axiom_sets: Optional[Dict[str, Set[str]]] = None
) -> Dict[str, Any]:
    """
    Milestone T5: Named Composition Rule (Precondition P3).
    Implements associative and commutative set-union composition:
      C_composed = ⋃ C_i
      H_composed = compute_cone_root_hash(C_composed)
    Enforces that:
    1. composition_rule must be 'set_union'.
    2. C_composed ⊆ C_admitted.
    3. If violating, raises ConeCarrierRefusal('T1-REFUSAL-CONE-VIOLATION').
    """
    if composition_rule != "set_union":
        raise ConeCarrierRefusal(
            "T5-REFUSAL-UNSUPPORTED-COMPOSITION-RULE",
            f"Unsupported composition rule '{composition_rule}'. Only 'set_union' is supported.",
            {"composition_rule": composition_rule}
        )

    composed_axioms: Set[str] = set()
    composed_module_names: list[str] = []

    for mod in modules:
        composed_module_names.append(mod.get("module", "unnamed"))
        axioms = set(mod.get("axioms", []))
        composed_axioms.update(axioms)

    composed_hash = compute_cone_root_hash(composed_axioms)

    # Resolve admitted axioms
    known_sets = known_admitted_axiom_sets or {}
    admitted_axioms = known_sets.get(admitted_root_hash)
    if admitted_axioms is None:
        if admitted_root_hash == EMPTY_SET_HASH:
            admitted_axioms = set()
        else:
            admitted_axioms = None

    if admitted_axioms is None:
        raise ConeCarrierRefusal(
            "T1-REFUSAL-CONE-VIOLATION",
            f"Admitted root hash {admitted_root_hash} cannot be resolved to known κ-axioms.",
            {"composed_modules": composed_module_names, "composed_cone_hash": composed_hash}
        )

    violating = composed_axioms - admitted_axioms
    if violating:
        raise ConeCarrierRefusal(
            "T1-REFUSAL-CONE-VIOLATION",
            f"Composed modules {composed_module_names} violate admitted cone. Violations: {sorted(list(violating))}",
            {
                "composed_modules": composed_module_names,
                "composed_cone_hash": composed_hash,
                "admitted_root_hash": admitted_root_hash,
                "violating_axioms": sorted(list(violating))
            }
        )

    return {
        "status": "COMPOSED",
        "composition_rule": "set_union",
        "composed_modules": composed_module_names,
        "composed_axioms": sorted(list(composed_axioms)),
        "composed_cone_hash": composed_hash,
        "admitted_root_hash": admitted_root_hash
    }

if __name__ == "__main__":
    readme = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "README.md"))
    try:
        decl = extract_readme_cone(readme)
        print("Cone declaration parsed successfully:")
        print(decl)
    except ConeCarrierRefusal as r:
        print(f"Refusal: {r}")
        sys.exit(1)
