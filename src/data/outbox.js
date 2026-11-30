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
 *   settleMs?: number,
 *   timers?: { set: (fn: () => void, ms: number) => any, clear: (id: any) => void },
 * }} deps
 */
export function createOutbox({
  eventId, storage, send, onResult, autoRetry = true,
  settleMs = 30_000, timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) },
}) {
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
  // つなぎの表示（012 の R1101、data-model.md）: 送り終えたが、まだサーバーから届いていない最新の値。メモリだけに持つ
  /** @type {Map<string, { rolls: number[], earlier: number[][], timer: any }>} */
  const settling = new Map();
  /** 送信中の op と、送信中にこの端末のその書き込みがサーバーから届いたか（012 の R1104） */
  let sendingOp = null;
  let echoSeen = false;

  function endSettle(docId) {
    const s = settling.get(docId);
    if (!s) return false;
    timers.clear(s.timer);
    settling.delete(docId);
    return true;
  }
  /** 置く（続けて書けたら置き換え、前の値を earlier に覚える）。30 秒のタイマーは置くたびにかけ直す（R1106） */
  function placeSettle(docId, rolls) {
    const prev = settling.get(docId);
    if (prev) timers.clear(prev.timer);
    const earlier = prev ? [...prev.earlier, prev.rolls] : [];
    const timer = timers.set(() => { if (endSettle(docId)) notify(); }, settleMs);
    settling.set(docId, { rolls, earlier, timer });
  }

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
      sendingOp = op;
      echoSeen = false;
      let res;
      try {
        res = await send(op);
      } catch {
        // 通信できないなど。残しておき、あとでやり直す
        sendingId = null;
        sendingOp = null;
        scheduleRetry();
        notify();
        return;
      }
      sendingId = null;
      retryDelay = 2000;
      // op を外す前に、つなぎの表示を置く（外したときの描き直しで、前の値に戻って見えないように。R1103）。
      // 送信中にこの書き込みがもう届いていたら置かず、前からのつなぎの表示も終える（R1104）
      if (res.status === 'written') {
        if (echoSeen) endSettle(op.docId);
        else placeSettle(op.docId, op.after);
      }
      sendingOp = null;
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
    /** 画面に出す値: 送信待ちのいちばん新しい after → つなぎの表示 → null（012 の R1102） */
    displayFor(docId) {
      return api.pendingFor(docId) ?? settling.get(docId)?.rolls ?? null;
    },
    /**
     * サーバーで確定した値が届いたことを知らせる。つなぎの表示を終えるかを決める（012 の R1105）。
     * mine は、その更新をこの端末が書いたか（session.js が updatedBy と自分の uid で決める）
     * @param {string} docId
     * @param {number[]} rolls
     * @param {{ mine?: boolean }} [from]
     */
    observe(docId, rolls, { mine = true } = {}) {
      const s = settling.get(docId);
      if (s) {
        // この端末が前に書いた値が遅れて届いたなら続ける。同じ値、どれとも違う値、ほかの端末の更新なら終える
        if (mine && !eq(rolls, s.rolls) && s.earlier.some((r) => eq(r, rolls))) return;
        endSettle(docId);
        notify();
      }
      // 送信中の書き込みが、送信の成功より先に届いた（R1104）
      if (mine && sendingOp?.docId === docId && eq(rolls, sendingOp.after)) echoSeen = true;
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
