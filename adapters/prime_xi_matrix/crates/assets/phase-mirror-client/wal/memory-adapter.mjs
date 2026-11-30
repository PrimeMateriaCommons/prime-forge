/**
 * In-memory WAL adapter with failure injection.
 *
 * Models IndexedDB's actual guarantee: each key write is atomic and durable on
 * its own, but a chain of key writes is not atomic. The adapter therefore
 * applies every write immediately and, once `crashAfter` writes have landed,
 * throws `SimulatedCrash` before the next one does. That reproduces the Day 2
 * failure mode the recovery pass exists for: an entry durably written while the
 * head pointer that would have committed it never landed.
 */

import { SimulatedCrash } from "./wal-core.mjs";

export class MemoryAdapter {
  #entries = new Map();
  #head;
  #writes = 0;
  #crashAfter = Infinity;

  get durableWrites() {
    return this.#writes;
  }

  crashAfterNext(writes) {
    this.#crashAfter = writes;
    return this;
  }

  reset() {
    this.#entries = new Map();
    this.#head = undefined;
    this.#writes = 0;
    this.#crashAfter = Infinity;
    return this;
  }

  #tick() {
    if (this.#writes >= this.#crashAfter) throw new SimulatedCrash(this.#writes);
    this.#writes++;
  }

  async readHead() {
    return this.#head;
  }

  async readEntries() {
    return [...this.#entries.values()].sort((a, b) => a.index - b.index).map((e) => ({ ...e }));
  }

  async apply(ops) {
    for (const op of ops) {
      this.#tick();
      if (op.op === "putEntry") {
        this.#entries.set(op.entry.index, { ...op.entry });
      } else if (op.op === "writeHead") {
        this.#head = op.head;
      } else if (op.op === "deleteFrom") {
        for (const key of [...this.#entries.keys()]) {
          if (key >= op.index) this.#entries.delete(key);
        }
      } else {
        throw new TypeError(`unknown WAL op: ${op.op}`);
      }
    }
  }

  async inspect() {
    return {
      head: this.#head,
      indexes: [...this.#entries.keys()].sort((a, b) => a - b),
      entries: [...this.#entries.values()].sort((a, b) => a.index - b.index),
    };
  }
}