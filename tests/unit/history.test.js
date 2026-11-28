import { describe, it, expect, beforeEach } from 'vitest';
import { createHistory, undoLast } from '../../src/data/history.js';
import { createOutbox, memoryStorage } from '../../src/data/outbox.js';

describe('createHistory:「1 つ戻す」の履歴（research.md の R3）', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });

  it('積んで、新しい順に取り出す', () => {
    const h = createHistory({ eventId: 'e1', storage });
    h.push({ opId: 'a', docId: 'p1_1', before: [], after: [1] });
    h.push({ opId: 'b', docId: 'p2_1', before: [], after: [2] });
    expect(h.pop().opId).toBe('b');
    expect(h.pop().opId).toBe('a');
    expect(h.pop()).toBeNull();
  });

  it('300 件を超えたら古いものを捨てる', () => {
    const h = createHistory({ eventId: 'e1', storage });
    for (let i = 0; i < 305; i++) h.push({ opId: String(i), docId: 'p1_1', before: [], after: [] });
    expect(h.size()).toBe(300);
    let last;
    for (let x; (x = h.pop());) last = x;
    expect(last.opId).toBe('5');
  });

  it('localStorage に残り、再読み込みしても使える', () => {
    createHistory({ eventId: 'e1', storage }).push({ opId: 'a', docId: 'p1_1', before: [], after: [1] });
    expect(createHistory({ eventId: 'e1', storage }).size()).toBe(1);
  });
});

describe('undoLast', () => {
  let storage, outbox, history;
  beforeEach(() => {
    storage = memoryStorage();
    outbox = createOutbox({ eventId: 'e1', storage, send: async () => ({ status: 'written' }), autoRetry: false });
    history = createHistory({ eventId: 'e1', storage });
  });

  const input = (docId, before, after) => {
    const op = outbox.enqueue({ kind: 'set', docId, before, after });
    history.push({ opId: op.opId, docId, before, after });
  };

  it('送信待ちに残っている操作は、取り消すだけ（送らない）', () => {
    input('p1_1', [], [7]);
    input('p1_1', [7], [7, 2]);
    const r = undoLast({ history, outbox });
    expect(r).toMatchObject({ canceled: true, entry: { docId: 'p1_1', after: [7, 2] } });
    expect(outbox.pending().map((o) => o.after)).toEqual([[7]]);
    expect(outbox.pendingFor('p1_1')).toEqual([7]);
  });

  it('もう送った操作は、undo の操作を足す', async () => {
    input('p1_1', [], [7]);
    await outbox.flush();
    const r = undoLast({ history, outbox });
    expect(r.canceled).toBe(false);
    expect(outbox.pending()).toHaveLength(1);
    expect(outbox.pending()[0]).toMatchObject({ kind: 'undo', docId: 'p1_1', before: [7], after: [] });
  });

  it('履歴が空なら null', () => {
    expect(undoLast({ history, outbox })).toBeNull();
  });
});
