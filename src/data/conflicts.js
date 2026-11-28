// 上書きの検出と通知（FR-031、research.md の R2）。
import { showToast } from '../ui/components/toast.js';

const isPrefix = (a, b) => a.length <= b.length && a.every((v, i) => b[i] === v);

/**
 * @param {{
 *   uid: string | null,
 *   lastWritten: number[] | null,
 *   pendingHere: boolean,
 *   incoming: { rolls: number[], updatedBy: string | null, hasPendingWrites: boolean, fromCache: boolean },
 * }} args
 */
export function shouldNotify({ uid, lastWritten, pendingHere, incoming }) {
  if (incoming.hasPendingWrites || incoming.fromCache) return false;
  if (!lastWritten || pendingHere) return false;
  if (incoming.updatedBy && incoming.updatedBy === uid) return false;
  return !isPrefix(lastWritten, incoming.rolls);
}

/**
 * event-store の更新を見て、上書きされたら「元に戻す」付きの通知を出す。
 * 「元に戻す」は session.record（session.js の recordRolls）で書く。
 * @param {{ store: any, outbox: any, nameOf: (docId: string) => string, uid: () => string|null, record: Function }} session
 */
export function watchConflicts(session) {
  const notified = new Map();
  session.store.onScoreChange((ch) => {
    const lastWritten = session.outbox.lastWritten(ch.docId);
    const ok = shouldNotify({
      uid: session.uid(),
      lastWritten,
      pendingHere: session.outbox.pendingFor(ch.docId) !== null,
      incoming: ch,
    });
    if (!ok) return;
    const key = JSON.stringify(ch.rolls);
    if (notified.get(ch.docId) === key) return;
    notified.set(ch.docId, key);
    showToast(`ほかの端末の入力で置き換わりました（${session.nameOf(ch.docId)}）。`, {
      kind: 'warn',
      key: `conflict-${ch.docId}`,
      action: {
        label: '元に戻す',
        onClick: () => session.record({ docId: ch.docId, before: ch.rolls, after: lastWritten, recordHistory: false }),
      },
    });
  });
}
