/**
 * IndexedDB adapter for the WAL: the `entries` store keyed by chain position
 * plus the `metadata` store holding the canonical `head_position`.
 *
 * Two implementation constraints shape this file.
 *
 * First, `crypto.subtle.digest` is a genuinely asynchronous boundary, and an
 * IndexedDB transaction commits as soon as the microtask queue drains with no
 * pending request. Hashing therefore happens in the core *before* the
 * transaction opens; `apply` receives finished entries and issues every request
 * synchronously so one transaction covers the whole batch. Awaiting a hash in
 * the middle of a write would raise TransactionInactiveError in a real browser.
 *
 * Second, `apply` is a single readwrite transaction spanning both stores, so an
 * append commits atomically. Orphans should therefore be impossible for a
 * writer using this adapter. The recovery pass still runs, because a log written
 * by an older or non-atomic writer must still open safely rather than present a
 * corrupt chain as valid.
 */

const DB_NAME = "phase-mirror-wal";
const DB_VERSION = 1;
const ENTRY_STORE = "entries";
const META_STORE = "metadata";
const HEAD_KEY = "head_position";

function promisify(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function openWalDb({
  indexeddb = globalThis.indexedDB,
  keyRange = globalThis.IDBKeyRange,
  dbName = DB_NAME,
} = {}) {
  if (!indexeddb) throw new Error("IndexedDB is not available in this context");
  if (!keyRange) throw new Error("IDBKeyRange is not available in this context");

  return new Promise((resolve, reject) => {
    const request = indexeddb.open(dbName, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ENTRY_STORE)) {
        db.createObjectStore(ENTRY_STORE, { keyPath: "index" });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: "key" });
      }
    };

    request.onblocked = () => reject(new Error(`opening ${dbName} is blocked by another connection`));
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

export class IndexedDbAdapter {
  #db;
  #keyRange;

  constructor(db, keyRange = globalThis.IDBKeyRange) {
    this.#db = db;
    this.#keyRange = keyRange;
    this.#db.onversionchange = () => this.close();
  }

  static async open(options) {
    const { indexeddb, keyRange, dbName } = options ?? {};
    const db = await openWalDb({ indexeddb, keyRange, dbName });
    return new IndexedDbAdapter(db, keyRange ?? globalThis.IDBKeyRange);
  }

  close() {
    this.#db.close();
  }

  async readHead() {
    const tx = this.#db.transaction([META_STORE], "readonly");
    const record = await promisify(tx.objectStore(META_STORE).get(HEAD_KEY));
    return record ? record.value : undefined;
  }

  async readEntries() {
    const tx = this.#db.transaction([ENTRY_STORE], "readonly");
    const rows = await promisify(tx.objectStore(ENTRY_STORE).getAll());
    return rows.sort((a, b) => a.index - b.index);
  }

  async apply(ops) {
    if (ops.length === 0) return;

    const tx = this.#db.transaction([ENTRY_STORE, META_STORE], "readwrite");
    const entries = tx.objectStore(ENTRY_STORE);
    const meta = tx.objectStore(META_STORE);

    // Every request below is issued synchronously. Inserting an await here
    // would let the transaction auto-commit before the batch finished.
    for (const op of ops) {
      if (op.op === "putEntry") {
        entries.put(op.entry);
      } else if (op.op === "writeHead") {
        meta.put({ key: HEAD_KEY, value: op.head });
      } else if (op.op === "deleteFrom") {
        this.#deleteFromCursor(entries, op.index);
      } else {
        throw new TypeError(`unknown WAL op: ${op.op}`);
      }
    }

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("WAL transaction aborted"));
    });
  }

  #deleteFromCursor(store, index) {
    const request = store.openCursor(this.#keyRange.lowerBound(index));
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      cursor.delete();
      cursor.continue();
    };
  }
}