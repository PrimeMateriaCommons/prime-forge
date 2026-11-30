# Canonical Admitted Axiom Cone Artifact & Derivation Ledger

**Document ID:** `CANONICAL-ADMITTED-CONE-RECORD-v1`  
**Governing Specification:** ADR-NNNN Rev 2 §2.2, Milestone T1/T2  
**Parent Workspace:** [`/run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT`](file:///run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT)  
**Governance State:** `NOT_EVALUATED`  

---

## 1. Primary Default Sentinel: Empty-Set Admitted Cone

By constitutional design, a fresh project initialized from this template admits **zero** axioms by default until an authorized human steward explicitly declares an expanded cone.

- **Canonical Admitted Axiom Set:** $\emptyset$ (empty set)
- **Canonical Serialization:** 0 bytes (empty UTF-8 string)
- **Canonical Hash Algorithm:** SHA-256
- **Canonical Admitted Root Hash:**
  ```text
  sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
  ```

### Independent Derivation Witness (POSIX Standard Coreutils)
An external auditor can verify this root hash without any Python runtime or template script:
```sh
echo -n "" | sha256sum
```
**Output:**
```text
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  -
```

---

## 2. Standard Foundational Cone Configurations

For projects that require Lean 4 foundational axioms, the canonical derivation rules are defined below.

### Canonical Serialization Rule:
1. Sort axiom identifiers lexicographically using standard ASCII/Unicode code point ordering (`LC_ALL=C sort`).
2. Join sorted identifiers with a single newline (`\n`).
3. Compute SHA-256 over the UTF-8 byte stream.

### Configuration A: Classical Logic Core (`propext` + `Classical.choice`)
- **Axiom Set:** `{"Classical.choice", "propext"}`
- **Sorted Serialization (no trailing newline):**
  ```text
  Classical.choice\npropext
  ```
- **Independent Derivation Command:**
  ```sh
  printf "Classical.choice\npropext" | sha256sum
  ```
- **Canonical Root Hash:**
  ```text
  sha256:5829b1f986ff02defea3d1025b471f2b56052b4bb0f77b21c79e3ed0837697ec
  ```

### Configuration B: Full Lean Foundation (`propext` + `Classical.choice` + `Quot.sound`)
- **Axiom Set:** `{"Classical.choice", "Quot.sound", "propext"}`
- **Sorted Serialization (no trailing newline):**
  ```text
  Classical.choice\nQuot.sound\npropext
  ```
- **Independent Derivation Command:**
  ```sh
  printf "Classical.choice\nQuot.sound\npropext" | sha256sum
  ```
- **Canonical Root Hash:**
  ```text
  sha256:118dbe3070706ccab3cf3c2b619838c8b87613556f4cb9e0b80a8c874e29f1d8
  ```

---

## 3. Immutability & Audit Ledger

| Configuration | Admitted Axiom Set | Canonical Tree / Root Hash | Governing Surface |
|---|---|---|---|
| **Default (Fail-Closed)** | $\emptyset$ | `sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | `template/README.md` (`admitted_root_hash`) |
| **Config A (Classical)** | `{Classical.choice, propext}` | `sha256:5829b1f986ff02defea3d1025b471f2b56052b4bb0f77b21c79e3ed0837697ec` | Project steward declaration |
| **Config B (Full Std)** | `{Classical.choice, Quot.sound, propext}` | `sha256:118dbe3070706ccab3cf3c2b619838c8b87613556f4cb9e0b80a8c874e29f1d8` | Project steward declaration |
