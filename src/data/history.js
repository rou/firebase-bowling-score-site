//「1 つ戻す」の履歴（FR-015、research.md の R3）。その端末で入力した投球だけを積む。

const MAX = 300;

/**
 * @param {{ eventId: string, storage: { getItem(k: string): string|null, setItem(k: string, v: string): void } }} deps
 */
export function createHistory({ eventId, storage }) {
  const KEY = `bowling:${eventId}:history`;
  let items = [];
  try { items = JSON.parse(storage.getItem(KEY) || '[]'); } catch { items = []; }
  const persist = () => { try { storage.setItem(KEY, JSON.stringify(items)); } catch { /* メモリには残る */ } };
  return {
    /** @param {{opId: string, docId: string, before: number[], after: number[]}} entry */
    push(entry) {
      items = [...items, entry].slice(-MAX);
      persist();
    },
    pop() {
      if (items.length === 0) return null;
      const e = items[items.length - 1];
      items = items.slice(0, -1);
      persist();
      return e;
    },
    size: () => items.length,
  };
}

/**
 * 1 つ戻す。送信待ちに残っている操作なら取り消すだけにし、もう送った操作なら undo の操作を足す。
 * undo の操作は、送るときにサーバーの値が before と違えば書かれない（FR-015a）。
 * @returns {{ entry: {opId: string, docId: string, before: number[], after: number[]}, canceled: boolean } | null}
 */
export function undoLast({ history, outbox }) {
  const entry = history.pop();
  if (!entry) return null;
  if (outbox.cancel(entry.opId)) return { entry, canceled: true };
  outbox.enqueue({ kind: 'undo', docId: entry.docId, before: entry.after, after: entry.before });
  return { entry, canceled: false };
}
