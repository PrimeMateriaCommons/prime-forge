# Milestone T4 Implementation & Ledger Migration Plan: Gate 3 Split

**Specification:** ADR-NNNN Rev 2 §2.4–2.5, Milestone T4 (`v0.5.0-t4`)  
**Parent Workspace:** [`/run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT)  
**Governance State:** `NOT_EVALUATED`  
**Precondition Alignment:** P2 Satisfied with Test; P4 Partially Satisfied; T3 Completed; G1 Signed Off (`594a203c`).  

---

## 1. Executive Summary

Milestone T4 transitions the Sedona spine crossing boundary at Gate 3 from a uniform post-hoc scanner to a **dual-track verification architecture**:
1. **Template-Generated Modules (`crossing_type: "template_generated"`):**
   - **`scan_status: "verified"`**: Modules falling cleanly within Class $\mathcal{C}$ with all imports resolved. Under the T3 theorem and G1 sign-off, their cone safety is established by construction; manual/full post-hoc inspection is bypassed.
   - **`scan_status: "scanned"`**: Modules carrying unresolved external imports or out-of-model constructs. These retain mandatory post-hoc kernel scanning and populate `scanner_result`.
2. **Hand-Written Modules (`crossing_type: "hand_written"`):**
   - Retain 100% existing Gate 3 post-hoc kernel inspection requirements. Legacy records without explicit `crossing_type` default to `hand_written` for fail-safe backward compatibility.

```mermaid
flowchart TD
    Module["Candidate Module at Gate 3"] --> CheckType{"crossing_type?"}
    
    CheckType -->|hand_written / legacy| HandTrack["Hand-Written Track<br/>Mandatory Gate 3 Post-Hoc Scan"]
    CheckType -->|template_generated| TempTrack{"scan_status?"}
    
    TempTrack -->|verified| VerifiedPath["Zero-Scan Fast Path<br/>Validate T3 Proof Witness & Cone Invariant"]
    TempTrack -->|scanned| FallbackPath["Retained Scanner Track<br/>Execute Gate 3 Scan -> Populate scanner_result"]
    
    HandTrack --> Decision["Gate 3 Verdict: certified / gate3_partial"]
    VerifiedPath --> Decision
    FallbackPath --> Decision
```

---

## 2. Ledger Schema Upgrade Specification (`v2`)

The Qortara ledger entry schema (`.qortara/ledger.jsonl`) is upgraded to support the dual-track crossing record.

### 2.1 Formal JSON Schema Definition

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "QortaraGate3CrossingRecord",
  "type": "object",
  "required": ["timestamp", "module", "crossing_type", "verdict"],
  "properties": {
    "timestamp": { "type": "string", "format": "date-time" },
    "module": { "type": "string" },
    "crossing_type": {
      "type": "string",
      "enum": ["template_generated", "hand_written"]
    },
    "template_portion": {
      "type": "object",
      "required": ["admitted_root_hash", "module_cone_hash", "evidence_tier", "scan_status"],
      "properties": {
        "admitted_root_hash": { "type": "string", "pattern": "^sha256:[a-f0-9]{64}$" },
        "module_cone_hash": { "type": "string", "pattern": "^sha256:[a-f0-9]{64}$" },
        "evidence_tier": { "type": "string", "enum": ["strong", "weak"] },
        "scan_status": { "type": "string", "enum": ["verified", "scanned"] },
        "unresolved_imports": {
          "type": "array",
          "items": { "type": "string" }
        },
        "scanner_result": {
          "type": "object",
          "required": ["scanned_cone_hash", "scan_passed"],
          "properties": {
            "scanned_cone_hash": { "type": "string", "pattern": "^sha256:[a-f0-9]{64}$" },
            "scan_passed": { "type": "boolean" },
            "scan_log_ref": { "type": "string" }
          }
        }
      }
    },
    "verdict": {
      "type": "string",
      "enum": ["certified", "gate3_partial", "refused"]
    }
  }
}
```

### 2.2 Invariant Constraints
1. **Provenance Coupling:** If `crossing_type == "template_generated"`, `template_portion` MUST be non-null and conform to the schema.
2. **Scanner Result Mutual Exclusivity:**
   - If `scan_status == "verified"`, `template_portion.scanner_result` MUST be omitted or null.
   - If `scan_status == "scanned"`, `template_portion.scanner_result` MUST be present and contain `scanned_cone_hash` and `scan_passed`.
3. **Verdict Determination:**
   - `scan_status == "verified"` $\implies$ `verdict == "certified"` (presuming admitted cone inclusion holds).
   - `scan_status == "scanned"` and `scan_passed == true` $\implies$ `verdict == "certified"`.
   - `scan_status == "scanned"` and `scan_passed == false` $\implies$ `verdict == "gate3_partial"` or `"refused"`.

---

## 3. Backward Compatibility & Migration Protocol

To support existing Phase 1–7 ledgers without invalidating previous crossing records:

1. **Default Classification:**
   Any legacy entry in `.qortara/ledger.jsonl` lacking a `crossing_type` field is parsed as:
   ```json
   {
     "crossing_type": "hand_written",
     "template_portion": null
   }
   ```
   This guarantees that historical records remain 100% valid and are treated with maximum conservatism (i.e. as having required full post-hoc scan).

2. **Migration Script (`scripts/migrate_ledger_v2.py`):**
   - Scans `.qortara/ledger.jsonl` and validates existing lines.
   - Creates an atomic backup `.qortara/ledger.jsonl.bak`.
   - Re-writes records into canonical schema v2 formatting while preserving content hashes and cryptographic attestations.

---

## 4. T4 Implementation Work Breakdown

| Task ID | Component | Description | Acceptance Criteria |
|---|---|---|---|
| **T4-01** | `cone_carrier.py` | Add `format_ledger_crossing_record()` method | Generates valid JSON conforming to Schema v2 from `evaluate_and_emit` return data. |
| **T4-02** | `gate3_checker.py` | Implement dual-track Gate 3 dispatch | Routes `verified` modules to fast path; executes scan on `scanned` and `hand_written`. |
| **T4-03** | `test_t4_gate3_split.py` | Author automated T4 acceptance suite | Verifies fast path, fallback path, scanner result recording, and refusal gating. |
| **T4-04** | `test_t4_ledger_migration.py` | Author backward-compatibility test | Verifies legacy records parse cleanly as `hand_written` and migration script preserves audit integrity. |
| **T4-05** | `run_audit.py` | Add `audit_t4()` suites (`AUD-T4-01` .. `AUD-T4-04`) | Extends formal audit harness to enforce Gate 3 split and ledger schema compliance under `--strict`. |

---

## 5. Risk Assessment & Safety Mitigations

- **Risk: Premature Zero-Scan Bypass.**
  - *Hazard:* A module claiming `scan_status: "verified"` might introduce unmodeled ambient instances or unchecked dependencies.
  - *Mitigation:* The Class-C parser (`check_class_c_membership`) strictly rejects all instance, syntax, macro, and elab directives, and checks transitive local imports. Any unresolvable import immediately forces `scan_status: "scanned"`, triggering the post-hoc kernel scan.
- **Risk: Ledger Corruption during Migration.**
  - *Hazard:* Upgrading the ledger alters existing line offsets or breaks auditability.
  - *Mitigation:* Dual-track parser accepts both v1 and v2 formats without mandatory in-place rewrites. Migration scripts run read-only validation passes before atomic file rotation.
