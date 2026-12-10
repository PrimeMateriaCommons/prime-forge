# `prime-av-parser`

## Executive Summary

`prime-av-parser` is the canonical parser, schema validator, and semantic oracle for the `.av` (`prism/av/1` / `PIRTM-AV 1`) artifact family. It provides strict structural validation, κ-label (`sha256:<64hex>`) enforcement, `docker.av` toolchain envelope parsing (Milestone 1.5, ADR-0158), and LF-canonical semantic hash verification (`av-schema-validate --semantic`).

## Reflection of Current State

- **Core `.av` Parser & Schema (`src/parser.rs`, `src/av_schema.rs`)**:
  - Validates `PIRTM-AV 1` headers (`content_hash`, `holo_hash`, `source_hash`), `tensors:`, `meta:`, and `end:`.
  - Enforces `sha256:<64hex>` κ-labels across all hash fields and corpus files.
- **`docker.av` Toolchain Distribution (`src/docker_av.rs`)**:
  - Parses and validates `prism/av/1` `docker.av` envelopes for `publish = false` toolchain crates (`prime-av-parser`, `gate-decide`).
  - Forbids mutable tags (`:` in repository path or `@`), allows `host:port` registry prefixes, and enforces `sha256:<64hex>` κ-labels for `digest`, `holo_proof`, and optional `xi_license`.
- **Semantic Oracle (`src/bin/av-schema-validate.rs`)**:
  - Supports `--semantic` to recompute the LF-canonical SHA-256 of the `tensors:` block, verify `content_hash`, and report `Proof Layer: ABSENT (zero sentinel)` vs. `PRESENT`.
- **Verification**:
  - `cargo test -p prime-av-parser`: 16/16 unit tests passing (including `docker_av` and positive/negative corpus tests).
