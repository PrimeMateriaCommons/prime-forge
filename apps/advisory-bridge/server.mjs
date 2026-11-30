/**
 * PRIME advisory model bridge (ADR-AM-0001).
 *
 * Loopback-only. No workspace context leaves this machine. The bridge returns
 * advisory drafts with provenance; it never emits a verdict, proof, or
 * attestation, and it never writes to kernel, gate, or governance paths.
 */

import http from 'node:http';
import { createHash } from 'node:crypto';
import {
  ADVISORY_NOTICE,
  PolicyError,
  advisoryResponse,
  buildSystemPrompt,
  clampNumber,
  resolveConfig,
  validateMessages,
} from './policy.mjs';

const config = resolveConfig();
const PORT = Number(process.env.PORT || 8787);
const MAX_BODY_BYTES = 1_000_000;

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new PolicyError('Request body too large.', 'BAD_REQUEST'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', reject);
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new PolicyError('Request body must be valid JSON.', 'BAD_REQUEST'));
      }
    });
  });
}

function hashText(text) {
  return createHash('sha256').update(text).digest('hex');
}

function upstreamEndpoint() {
  return config.mode === 'ollama'
    ? `${config.baseUrl}/api/chat`
    : `${config.baseUrl}/v1/chat/completions`;
}

async function callUpstream(messages, { temperature, topP, maxTokens }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const payload =
      config.mode === 'ollama'
        ? {
            model: config.model,
            messages,
            stream: false,
            options: { temperature, top_p: topP, num_predict: maxTokens },
          }
        : {
            model: config.model,
            messages,
            stream: false,
            temperature,
            top_p: topP,
            max_tokens: maxTokens,
          };

    const res = await fetch(upstreamEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 400);
      throw new PolicyError(
        `Local model server returned HTTP ${res.status}: ${detail}`,
        'UPSTREAM_ERROR'
      );
    }

    const data = await res.json();
    if (config.mode === 'ollama') {
      const text = typeof data?.message?.content === 'string' ? data.message.content.trim() : '';
      if (!text) throw new PolicyError('Local model returned an empty completion.', 'UPSTREAM_ERROR');
      return {
        text,
        tokens: typeof data.eval_count === 'number' ? data.eval_count : Math.ceil(text.length / 3.8),
        model: typeof data.model === 'string' ? data.model : config.model,
      };
    }

    const text =
      typeof data?.choices?.[0]?.message?.content === 'string'
        ? data.choices[0].message.content.trim()
        : '';
    if (!text) throw new PolicyError('Local model returned an empty completion.', 'UPSTREAM_ERROR');
    return {
      text,
      tokens:
        typeof data?.usage?.completion_tokens === 'number'
          ? data.usage.completion_tokens
          : Math.ceil(text.length / 3.8),
      model: typeof data.model === 'string' ? data.model : config.model,
    };
  } catch (error) {
    if (error instanceof PolicyError) throw error;
    throw new PolicyError(
      `No local model server reachable at ${config.baseUrl} (${config.mode}).`,
      'LOCAL_LLM_UNAVAILABLE'
    );
  } finally {
    clearTimeout(timer);
  }
}

function errorBody(error) {
  return {
    ok: false,
    code: error instanceof PolicyError ? error.code : 'INTERNAL_ERROR',
    error: error instanceof Error ? error.message : 'Unknown error',
    advisory: true,
    notice: ADVISORY_NOTICE,
  };
}

async function handleDraft(req, res) {
  const body = await readJson(req);
  const messages = validateMessages(body.messages);
  const system = buildSystemPrompt(body.system, body.retrievedEvidence);
  const params = {
    temperature: clampNumber(body.temperature, 0.35, 0, 1),
    topP: clampNumber(body.top_p, 0.9, 0, 1),
    maxTokens: Math.round(clampNumber(body.max_tokens, 384, 64, 1024)),
  };
  const outgoing = [{ role: 'system', content: system }, ...messages];
  const completion = await callUpstream(outgoing, params);
  const advisory = advisoryResponse(completion.text, completion.tokens, {
    model: completion.model,
    modelDigest: body.modelDigest ?? null,
    quantisation: body.quantisation ?? null,
    promptHash: hashText(system),
    corpusRevision: body.corpusRevision ?? null,
    embeddingModelDigest: body.embeddingModelDigest ?? null,
    indexDigest: body.indexDigest ?? null,
    mcpTools: body.mcpTools ?? [],
    hostClass: body.hostClass ?? null,
    gateCommands: body.gateCommands ?? [],
    schemaValid: Boolean(body.schemaValid),
    negativeControls: body.negativeControls ?? [],
    reviewer: body.reviewer ?? null,
  });

  if (req.url === '/api/chat') {
    sendJson(res, 200, {
      ok: true,
      model: completion.model,
      message: { role: 'assistant', content: advisory.text },
      eval_count: advisory.tokens,
      ...advisory,
    });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    model: completion.model,
    choices: [{ index: 0, message: { role: 'assistant', content: advisory.text }, finish_reason: 'stop' }],
    usage: { completion_tokens: advisory.tokens },
    ...advisory,
  });
}

const server = http.createServer(async (req, res) => {
  const path = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && path === '/health') {
    sendJson(res, 200, {
      ok: true,
      advisory: true,
      notice: ADVISORY_NOTICE,
      backend: config.mode,
      baseUrl: config.baseUrl,
      model: config.model,
      loopbackEnforced: true,
      readOnlyMcp: true,
    });
    return;
  }

  if (req.method === 'POST' && (path === '/v1/chat/completions' || path === '/api/chat')) {
    try {
      await handleDraft(req, res);
    } catch (error) {
      const status =
        error instanceof PolicyError && error.code === 'BAD_REQUEST'
          ? 400
          : error instanceof PolicyError && error.code === 'UPSTREAM_ERROR'
            ? 502
            : 503;
      sendJson(res, status, errorBody(error));
    }
    return;
  }

  sendJson(res, 404, errorBody(new PolicyError('Not found.', 'NOT_FOUND')));
});

server.listen(PORT, '127.0.0.1', () => {
  process.stderr.write(
    `[advisory-bridge] loopback ${config.mode} bridge on http://127.0.0.1:${PORT}; advisory only\n`
  );
});
