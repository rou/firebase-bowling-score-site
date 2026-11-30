// 送信待ちリストの操作を runTransaction で送る（research.md の R1・R2）。
// トランザクションの中で、イベントの期限とゲーム数、サーバーの今の rolls を読んで判定する。
import { runTransaction, doc, serverTimestamp } from 'firebase/firestore';
import { db, currentUid } from '../firebase.js';
import { decide } from './outbox.js';
import { parseScoreId, versionOf } from './event-store.js';
import { isValidRolls } from '../score/bowling.js';

/** @param {string} eventId */
export function makeFirestoreSender(eventId) {
  const eventRef = doc(db, 'events', eventId);
  return async (op) => {
    const uid = currentUid();
    if (!uid) throw Object.assign(new Error('まだ認証が済んでいません'), { code: 'unauthenticated' });
    if (!isValidRolls(op.after)) return { status: 'rejected', reason: 'invalid' };
    const { game } = parseScoreId(op.docId);
    const ref = doc(db, 'events', eventId, 'scores', op.docId);
    try {
      return await runTransaction(db, async (tx) => {
        const ev = await tx.get(eventRef);
        if (!ev.exists()) return { status: 'rejected', reason: 'missing' };
        const e = ev.data();
        if (e.writableUntil?.toMillis && e.writableUntil.toMillis() <= Date.now()) return { status: 'rejected', reason: 'expired' };
        if (game > e.gameCount) return { status: 'rejected', reason: 'game-deleted' };
        const snap = await tx.get(ref);
        if (!snap.exists()) return { status: 'rejected', reason: 'game-deleted' };
        const server = snap.data().rolls ?? [];
        // この書き込みが置き換える版。つなぎの表示を、いつ終えるかに使う（012 の R1104）
        const base = versionOf(snap.data().updatedAt);
        const d = decide(op, server);
        if (!d.write) return { status: 'undo-conflict' };
        tx.update(ref, { rolls: op.after, updatedAt: serverTimestamp(), updatedBy: uid });
        return { status: 'written', replaced: d.conflict ? server : null, base };
      });
    } catch (err) {
      // ルールで拒否された（期限切れなど）ものはやり直しても通らない
      if (err?.code === 'permission-denied') return { status: 'rejected', reason: 'denied' };
      throw err;
    }
  };
}
