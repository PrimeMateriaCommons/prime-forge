/**
 * Write-ahead log core for the Phase Mirror browser client.
 *
 * Storage design is the IndexedDB keyed-position option chosen for Day 2:
 * an `entries` object store keyed by a monotonically increasing chain position,
 * plus a `metadata` store holding the canonical `head_position`.
 *
 * IndexedDB provides atomicity per key, not per chain, so a crash between the
 * entry write and the head-pointer write leaves an orphan. `recover()` is the
 * deterministic boot pass that resolves that, per the recovery protocol in
 * docs/Browser Agent Architecture Review.md: purge every entry above the head,
 * then validate the SHA-256 chain backwards to index 0.
 *
 * This module is deliberately free of DOM, IndexedDB and framework references.
 * It talks to an injected adapter, which is what lets the same durability code
 * run under `node --test` and inside a browser with no build step.
 */

export const GENESIS = "0".repeat(64);

export class SimulatedCrash extends Error {
  constructor(writesApplied) {
    super(`simulated crash after ${writesApplied} durable key write(s)`);
    this.name = "SimulatedCrash";
    this.writesApplied = writesApplied;
  }
}

function canonicalize(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(",")}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(",")}}`;
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashOf({ index, payload, prevHash }) {
  return sha256Hex(canonicalize({ index, payload, prevHash }));
}

export class Wal {
  #adapter;
  #head = -1;
  #entries = [];

  constructor(adapter) {
    this.#adapter = adapter;
  }

  async #commit(ops) {
    await this.#adapter.apply(ops);
    for (const op of ops) {
      if (op.op === "putEntry") {
        this.#entries = [...this.#entries.filter((e) => e.index !== op.entry.index), { ...op.entry }];
      } else if (op.op === "deleteFrom") {
        this.#entries = this.#entries.filter((e) => e.index < op.index);
      } else if (op.op === "writeHead") {
        this.#head = op.head;
      }
    }
  }

  get head() {
    return this.#head;
  }

  get entries() {
    return this.#entries.map((e) => ({ ...e }));
  }

  get committedCount() {
    return this.#head + 1;
  }

  /**
   * Boot pass. Returns the durable prefix and a report describing every
   * mutation recovery made, so that a purge or truncation is auditable rather
   * than silent.
   */
  async recover() {
    const report = {
      orphansPurged: [],
      truncatedFrom: null,
      chainRepaired: false,
    };

    const storedHead = await this.#adapter.readHead();
    const head = typeof storedHead === "number" ? storedHead : -1;
    let entries = await this.#adapter.readEntries();

    const maxIndex = entries.reduce((m, e) => Math.max(m, e.index), -1);
    if (maxIndex > head) {
      report.orphansPurged = entries.filter((e) => e.index > head).map((e) => e.index);
      await this.#commit([{ op: "deleteFrom", index: head + 1 }]);
      entries = entries.filter((e) => e.index <= head);
    }

    // Validate backwards from the head to index 0. The loop walks down, so it
    // must assume the whole log is good and narrow only at the point it fails:
    // a break at position i means the verified prefix ends at i - 1.
    const byIndex = new Map(entries.map((e) => [e.index, e]));
    let validThrough = head;
    for (let i = head; i >= 0; i--) {
      const entry = byIndex.get(i);
      if (!entry) {
        validThrough = i - 1;
        break;
      }
      if ((await hashOf(entry)) !== entry.hash) {
        validThrough = i - 1;
        break;
      }
      if (i > 0) {
        const predecessor = byIndex.get(i - 1);
        // A missing predecessor breaks contiguity at i - 1 itself, so the
        // verified prefix ends one position lower than in the cases above.
        if (!predecessor) {
          validThrough = i - 2;
          break;
        }
        if (entry.prevHash !== predecessor.hash) {
          validThrough = i - 1;
          break;
        }
      }
    }

    if (validThrough !== head) {
      report.truncatedFrom = validThrough + 1;
      report.chainRepaired = true;
      await this.#commit([
        { op: "deleteFrom", index: validThrough + 1 },
        { op: "writeHead", head: validThrough },
      ]);
    }

    this.#head = validThrough;
    this.#entries = entries.filter((e) => e.index <= validThrough);
    return { head: this.#head, entries: this.entries, report };
  }

  async append(payload) {
    const index = this.#head + 1;
    const prevHash = index === 0 ? GENESIS : this.#entries[index - 1].hash;
    const entry = { index, payload, prevHash, hash: await hashOf({ index, payload, prevHash }) };

    await this.#commit([
      { op: "putEntry", entry },
      { op: "writeHead", head: index },
    ]);

    return { ...entry };
  }

  async verify() {
    let prevHash = GENESIS;
    for (let i = 0; i < this.#entries.length; i++) {
      const entry = this.#entries[i];
      if (entry.index !== i) return false;
      if (entry.prevHash !== prevHash) return false;
      if ((await hashOf(entry)) !== entry.hash) return false;
      prevHash = entry.hash;
    }
    return prevHash === (this.#head === -1 ? GENESIS : this.#entries[this.#head].hash);
  }
}