// 送信待ちリスト（FR-028・FR-029、research.md の R1・R2）。
// 投球の追加・修正・取り消しを「before だった rolls を after にする」操作として端末に貯め、古い順に 1 件ずつ送る。
// 送る処理（runTransaction）は firestore-sender.js にあり、ここでは受け取った send を呼ぶだけにする（テストのため）。

const eq = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * トランザクションの中で、サーバーの今の rolls を見てどうするかを決める（research.md の R2 の表）。
 * @param {{kind: 'set'|'undo', before: number[]}} op
 * @param {number[]} serverRolls
 * @returns {{write: boolean, conflict: boolean}}
 */
export function decide(op, serverRolls) {
  const same = eq(serverRolls, op.before);
  if (op.kind === 'undo' && !same) return { write: false, conflict: true };
  return { write: true, conflict: !same };
}

/** テストやプライベートブラウズ用の、メモリ上の storage */
export function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}

function load(storage, key, fallback) {
  try {
    const t = storage.getItem(key);
    return t ? JSON.parse(t) : fallback;
  } catch {
    return fallback;
  }
}
function save(storage, key, value) {
  try { storage.setItem(key, JSON.stringify(value)); } catch { /* 容量オーバーなど。メモリ上には残る */ }
}

let counter = 0;
const newOpId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * @typedef {{ opId: string, kind: 'set'|'undo', docId: string, before: number[], after: number[], createdAt: number }} Op
 * @typedef {{ status: 'written', replaced?: number[]|null } | { status: 'undo-conflict' } | { status: 'rejected', reason: string }} SendResult
 *
 * @param {{
 *   eventId: string,
 *   storage: Storage | ReturnType<typeof memoryStorage>,
 *   send: (op: Op) => Promise<SendResult>,
 *   onResult?: (op: Op, res: SendResult) => void,
 *   autoRetry?: boolean,
 * }} deps
 */
export function createOutbox({ eventId, storage, send, onResult, autoRetry = true }) {
  const KEY = `bowling:${eventId}:outbox`;
  const FAILED = `bowling:${eventId}:failed`;
  const LAST = `bowling:${eventId}:lastWritten`;
  /** @type {Op[]} */
  let ops = load(storage, KEY, []);
  let failedOps = load(storage, FAILED, []);
  let last = load(storage, LAST, {});
  let sendingId = null;
  let flushing = null;
  let retryTimer = null;
  let retryDelay = 2000;
  const listeners = new Set();

  const persist = () => save(storage, KEY, ops);
  const notify = () => { for (const fn of listeners) fn(); };

  function scheduleRetry() {
    if (!autoRetry || retryTimer) return;
    retryTimer = setTimeout(() => { retryTimer = null; api.flush(); }, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 60_000);
  }

  async function doFlush() {
    while (ops.length > 0) {
      const op = ops[0];
      sendingId = op.opId;
      let res;
      try {
        res = await send(op);
      } catch {
        // 通信できないなど。残しておき、あとでやり直す
        sendingId = null;
        scheduleRetry();
        notify();
        return;
      }
      sendingId = null;
      retryDelay = 2000;
      ops = ops.filter((o) => o.opId !== op.opId);
      persist();
      if (res.status === 'written') {
        last = { ...last, [op.docId]: { rolls: op.after, at: Date.now() } };
        save(storage, LAST, last);
      } else if (res.status === 'rejected') {
        failedOps = [...failedOps, { ...op, reason: res.reason }];
        save(storage, FAILED, failedOps);
      }
      notify();
      onResult?.(op, res);
    }
  }

  const api = {
    /**
     * @param {{kind: 'set'|'undo', docId: string, before: number[], after: number[]}} partial
     * @returns {Op}
     */
    enqueue(partial) {
      const op = { opId: newOpId(), createdAt: Date.now(), ...partial, before: [...partial.before], after: [...partial.after] };
      ops = [...ops, op];
      persist();
      notify();
      return op;
    },
    /** 送信待ちの操作（古い順） */
    pending: () => ops.slice(),
    /** そのドキュメントの最後の操作の after。無ければ null（画面に重ねる、T039） */
    pendingFor(docId) {
      for (let i = ops.length - 1; i >= 0; i--) if (ops[i].docId === docId) return ops[i].after;
      return null;
    },
    /** まだ送っていない、そのドキュメントの最後の操作だけ取り消せる */
    cancel(opId) {
      const i = ops.findIndex((o) => o.opId === opId);
      if (i < 0 || opId === sendingId) return false;
      const docId = ops[i].docId;
      if (ops.slice(i + 1).some((o) => o.docId === docId)) return false;
      ops = ops.filter((o) => o.opId !== opId);
      persist();
      notify();
      return true;
    },
    /** 送り始める。送っている途中なら、その完了を待つ */
    flush() {
      if (!flushing) {
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
        flushing = doFlush().finally(() => { flushing = null; });
      }
      return flushing;
    },
    /** 記録できなかった操作（期限切れ・ゲームの削除） */
    failed: () => failedOps.slice(),
    clearFailed() { failedOps = []; save(storage, FAILED, failedOps); notify(); },
    /** この端末が最後に書けた rolls（上書きの通知と復元、R2） */
    lastWritten: (docId) => last[docId]?.rolls ?? null,
    isSending: () => sendingId !== null,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  return api;
}
