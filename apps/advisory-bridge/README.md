# PRIME Advisory Model Bridge

Production implementation of `docs/adr/advisory-model/ADR-AM-0001`.

This is a **loopback-only advisory bridge**. It drafts; it does not judge.
`prime-kernel`, LexLean, `gate-scanner`, the Sentinel Gate, phase audits, and
Phase 7 `evaluate()` keep the last word.

## Run

```bash
cd apps/advisory-bridge
LOCAL_LLM_MODEL=qwen2.5-coder:3b npm start
npm test
```

Endpoints:

- `GET /health` — config, loopback enforcement, read-only MCP status.
- `POST /v1/chat/completions` — OpenAI-compatible draft endpoint.
- `POST /api/chat` — Ollama-compatible draft endpoint.

Environment:

| Variable | Default | Meaning |
|---|---|---|
| `LOCAL_LLM_BASE_URL` | `http://127.0.0.1:11434` | Loopback model server. Non-loopback is rejected. |
| `LOCAL_LLM_MODEL` | `qwen2.5-coder:3b` | Model tag; pin by digest in the acceptance record. |
| `LOCAL_LLM_API_MODE` | `ollama` | `ollama` or `openai`. |
| `LOCAL_LLM_TIMEOUT_MS` | `60000` | Upstream timeout. |
| `PORT` | `8787` | Loopback listen port. |

## Wiring from the co-pilot UI

The adjacent `prismagi` checkout can use this bridge as its OpenAI-compatible
local endpoint:

```bash
LOCAL_LLM_API_MODE=openai
LOCAL_LLM_BASE_URL=http://127.0.0.1:8787
LOCAL_LLM_MODEL=qwen2.5-coder:3b
```

The UI bridge remains loopback-only, so it cannot forward to a remote service.

## Advisory boundary

Every response contains:

```json
{
  "advisory": true,
  "notice": "Model output is advisory. Verify against kernel/tool evidence before executing any directive.",
  "authorityClaimDetected": false,
  "provenance": { "...": "...", "readyForReview": false }
}
```

`readyForReview` is true only when a model digest, prompt hash, and schema
validation result are supplied. Reviewer acceptance is still required; a gate
pass alone does not merge a draft.

`policy.mjs` enforces the pure rules: loopback URLs, message bounds, untrusted
evidence quoting, authority-claim detection, read-only MCP allow-list, licence
declaration, and provenance completeness. `test/policy.test.mjs` includes the
prompt-injection and write-tool negative controls.

See `VERIFICATION.md` for recorded commands and results.


## Minimal Activation & Cone Boundary Specification (Milestone T1 / P11)

<!-- BEGIN TEMPLATE-CONE -->
```toml
[cone]
spec = "uor/template-cone/v1"
admitted_root_hash = "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
composition_rule = "set_union"

[governance]
authority = "autonomous-decentralized-steward"
read_only_invariant = true
fail_closed = true
```
<!-- END TEMPLATE-CONE -->
