// イベントごとの、監視・送信待ちリスト・「1 つ戻す」の履歴・上書きの検出をまとめる。
import { authReady, currentUid } from '../firebase.js';
import { getEventStore, parseScoreId } from './event-store.js';
import { createOutbox, memoryStorage } from './outbox.js';
import { createHistory } from './history.js';
import { makeFirestoreSender } from './firestore-sender.js';
import { watchConflicts } from './conflicts.js';
import { showToast } from '../ui/components/toast.js';

const sessions = new Map();

function pickStorage() {
  try {
    const k = '__bowling_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    return memoryStorage();
  }
}

const REASONS = {
  expired: '編集期間が終わっていた',
  'game-deleted': 'ゲームが削除されていた',
  missing: 'イベントが見つからなかった',
  denied: '保存が許可されなかった',
  invalid: '投球の並びが正しくなかった',
};

/** @param {string} eventId */
export function getSession(eventId) {
  if (sessions.has(eventId)) return sessions.get(eventId);
  const storage = pickStorage();
  const store = getEventStore(eventId);
  const nameOf = (docId) => {
    const { playerId, game } = parseScoreId(docId);
    const p = store.state.players.find((x) => x.id === playerId);
    return `${p ? p.name : '（削除されたメンバー）'}・ゲーム ${game}`;
  };
  const outbox = createOutbox({
    eventId,
    storage,
    send: makeFirestoreSender(eventId),
    // 書けた時点で手元のサーバーの値が同じなら、つなぎの表示を置かない（012 の R1104）
    serverRolls: (docId) => store.state.scores.get(docId)?.rolls ?? null,
    onResult(op, res) {
      if (res.status === 'undo-conflict') {
        showToast(`ほかの端末で変更されたため戻せません（${nameOf(op.docId)}）。`, { kind: 'warn', key: `undo-${op.docId}` });
      } else if (res.status === 'rejected') {
        const n = outbox.failed().length;
        showToast(`記録できなかった投球が ${n} 件あります（${nameOf(op.docId)}: ${REASONS[res.reason] ?? res.reason}）。`, {
          kind: 'warn', key: 'failed',
          action: { label: '一覧を見る', onClick: () => showFailedList(session) },
        });
      }
    },
  });
  const history = createHistory({ eventId, storage });
  // 表示は送信待ち → つなぎの表示 → サーバーの値。「送信待ち」は送信待ちだけ（012 の R1102）
  store.setOverlay((docId) => outbox.displayFor(docId), (docId) => outbox.pendingFor(docId));
  outbox.subscribe(() => store.refresh());
  // サーバーで確定した値が届いたら、つなぎの表示を終えるかを決める（012 の R1105）
  store.onScoreChange((ch) => {
    if (!ch.hasPendingWrites && !ch.fromCache) outbox.observe(ch.docId, ch.rolls);
  });

  const session = { eventId, store, outbox, history, nameOf, uid: currentUid };
  session.record = (change) => recordRolls(session, change);

  // 上書きの検出（FR-031）
  watchConflicts(session);

  // 自動で送る（FR-029）: 認証の完了、オンラインに戻ったとき、起動時
  authReady.then(() => outbox.flush());
  window.addEventListener('online', () => outbox.flush());

  sessions.set(eventId, session);
  return session;
}

/**
 * 投球を記録する。送信待ちリストに足し、「1 つ戻す」の履歴に積み、送り始める。
 * @param {ReturnType<typeof getSession>} session
 * @param {{ docId: string, before: number[], after: number[], recordHistory?: boolean }} change
 */
export function recordRolls(session, { docId, before, after, recordHistory = true }) {
  const op = session.outbox.enqueue({ kind: 'set', docId, before, after });
  if (recordHistory) session.history.push({ opId: op.opId, docId, before, after });
  session.outbox.flush();
  return op;
}

/** 記録できなかった投球の一覧（メンバー・ゲーム・ピン数）を出す */
export function showFailedList(session) {
  const items = session.outbox.failed();
  if (!items.length) return;
  const lines = items.map((o) => `・${session.nameOf(o.docId)}: ${o.after.join(', ') || '（投球なし）'}（${REASONS[o.reason] ?? o.reason}）`);
  if (window.confirm(`記録できなかった投球:\n${lines.join('\n')}\n\nこの一覧を消しますか？（入力し直したあとに消してください）`)) {
    session.outbox.clearFailed();
  }
}
