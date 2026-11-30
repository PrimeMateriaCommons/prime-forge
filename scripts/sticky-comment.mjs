#!/usr/bin/env node
// Sticky PR comment planner/applier for the PRIME harness report (ADR-TH-0007).
// The planner is pure so the fail-then-pass report test can run offline.

export const MARKER = "<!-- prime-harness-report -->";

export function planStickyComment({ body, comments }) {
  if (typeof body !== "string" || !body.includes(MARKER)) {
    throw new Error("report body must contain the sticky marker");
  }
  if (!Array.isArray(comments)) {
    throw new Error("comments must be an array");
  }
  const marked = comments.filter((comment) =>
    typeof comment?.body === "string" && comment.body.includes(MARKER),
  );
  if (marked.length > 1) {
    return {
      action: "error",
      reason: `multiple sticky comments found (${marked.length}); refusing to guess`,
    };
  }
  if (marked.length === 1) {
    return { action: "update", id: marked[0].id, body };
  }
  return { action: "create", body };
}

export function requiredSections(body) {
  return ["Verification", "Performance", "Agreement", "Documentation"].filter(
    (section) => body.includes(`## ${section}`),
  );
}

async function githubRequest(path, init = {}) {
  const token = process.env.GITHUB_TOKEN;
  const repository = process.env.GITHUB_REPOSITORY;
  if (!token || !repository) {
    throw new Error("GITHUB_TOKEN and GITHUB_REPOSITORY are required for --apply");
  }
  const response = await fetch(`https://api.github.com/repos/${repository}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

async function apply(body) {
  const issue = process.env.PR_NUMBER;
  if (!issue) {
    throw new Error("PR_NUMBER is required for --apply");
  }
  const base = `/issues/${encodeURIComponent(issue)}/comments`;
  const existing = await githubRequest(`${base}?per_page=100`);
  const plan = planStickyComment({ body, comments: existing });
  if (plan.action === "error") {
    throw new Error(plan.reason);
  }
  if (plan.action === "update") {
    await githubRequest(`/issues/comments/${encodeURIComponent(plan.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ body: plan.body }),
    });
    return `updated ${plan.id}`;
  }
  const created = await githubRequest(base, {
    method: "POST",
    body: JSON.stringify({ body: plan.body }),
  });
  return `created ${created.id}`;
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "--plan") {
    const statePath = rest[0];
    if (!statePath) {
      throw new Error("--plan requires a state JSON path");
    }
    const { readFile } = await import("node:fs/promises");
    const state = JSON.parse(await readFile(statePath, "utf8"));
    const plan = planStickyComment(state);
    process.stdout.write(JSON.stringify({ ...plan, sections: requiredSections(plan.body ?? "") }) + "\n");
    return plan.action === "error" ? 1 : 0;
  }
  if (command === "--apply") {
    const reportPath = rest[0];
    if (!reportPath) {
      throw new Error("--apply requires a report file path");
    }
    const { readFile } = await import("node:fs/promises");
    const body = await readFile(reportPath, "utf8");
    const sections = requiredSections(body);
    if (sections.length !== 4) {
      throw new Error(`report must have exactly four sections; found ${sections.join(", ")}`);
    }
    process.stdout.write(`sticky comment ${await apply(body)}\n`);
    return 0;
  }
  throw new Error("usage: sticky-comment.mjs --plan STATE.json | --apply REPORT.md");
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch((error) => {
    console.error(`sticky comment FAIL: ${error.message}`);
    process.exit(1);
  });
}
