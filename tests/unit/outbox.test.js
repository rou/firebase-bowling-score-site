import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { decide, createOutbox, memoryStorage } from '../../src/data/outbox.js';

describe('decide: トランザクションの中での判定（research.md の R2）', () => {
  it('set: before と一致したら書く（食い違いなし）', () => {
    expect(decide({ kind: 'set', before: [7], after: [7, 3] }, [7])).toEqual({ write: true, conflict: false });
  });
  it('set: before と違っても書く（最後に同期した方を正、FR-031）', () => {
    expect(decide({ kind: 'set', before: [7], after: [7, 3] }, [7, 2])).toEqual({ write: true, conflict: true });
  });
  it('undo: before と一致したら書く', () => {
    expect(decide({ kind: 'undo', before: [7, 3], after: [7] }, [7, 3])).toEqual({ write: true, conflict: false });
  });
  it('undo: before と違えば書かずに知らせる（FR-015a）', () => {
    expect(decide({ kind: 'undo', before: [7, 3], after: [7] }, [7, 2])).toEqual({ write: false, conflict: true });
  });
});

describe('createOutbox: 送信待ちリスト（research.md の R1）', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });

  const make = (send, extra = {}) => createOutbox({ eventId: 'e1', storage, send, autoRetry: false, ...extra });

  it('古い順に 1 件ずつ送る', async () => {
    const sent = [];
    let inFlight = 0;
    const box = make(async (op) => {
      inFlight++;
      expect(inFlight).toBe(1);
      sent.push(op.after);
      await new Promise((r) => setTimeout(r, 1));
      inFlight--;
      return { status: 'written' };
    });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [1] });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [1], after: [1, 2] });
    box.enqueue({ kind: 'set', docId: 'p2_1', before: [], after: [9] });
    await box.flush();
    expect(sent).toEqual([[1], [1, 2], [9]]);
    expect(box.pending()).toHaveLength(0);
  });

  it('送るのに失敗したら残し、そこで止める', async () => {
    let fail = true;
    const sent = [];
    const box = make(async (op) => {
      if (fail) throw Object.assign(new Error('offline'), { code: 'unavailable' });
      sent.push(op.after);
      return { status: 'written' };
    });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [1] });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [1], after: [1, 2] });
    await box.flush();
    expect(box.pending()).toHaveLength(2);
    fail = false;
    await box.flush();
    expect(sent).toEqual([[1], [1, 2]]);
    expect(box.pending()).toHaveLength(0);
  });

  it('localStorage に保存して読み戻せる（再読み込みしても消えない、FR-028）', () => {
    const a = make(async () => ({ status: 'written' }));
    a.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [10] });
    const b = make(async () => ({ status: 'written' }));
    expect(b.pending()).toHaveLength(1);
    expect(b.pending()[0]).toMatchObject({ kind: 'set', docId: 'p1_1', before: [], after: [10] });
    expect(typeof b.pending()[0].opId).toBe('string');
  });

  it('イベントごとに分けて保存する', () => {
    make(async () => ({ status: 'written' })).enqueue({ kind: 'set', docId: 'x_1', before: [], after: [1] });
    const other = createOutbox({ eventId: 'e2', storage, send: async () => ({ status: 'written' }), autoRetry: false });
    expect(other.pending()).toHaveLength(0);
  });

  it('pendingFor は、そのドキュメントの最後の操作の after を返す（画面に重ねる）', () => {
    const box = make(async () => ({ status: 'written' }));
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [3] });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [3], after: [3, 4] });
    expect(box.pendingFor('p1_1')).toEqual([3, 4]);
    expect(box.pendingFor('p2_1')).toBeNull();
  });

  it('書けたら lastWritten を更新する', async () => {
    const box = make(async () => ({ status: 'written' }));
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [3, 4] });
    await box.flush();
    expect(box.lastWritten('p1_1')).toEqual([3, 4]);
    const again = make(async () => ({ status: 'written' }));
    expect(again.lastWritten('p1_1')).toEqual([3, 4]);
  });

  it('undo が食い違ったら、結果を知らせて送信待ちから外す', async () => {
    const results = [];
    const box = make(async () => ({ status: 'undo-conflict' }), { onResult: (op, res) => results.push([op.kind, res.status]) });
    box.enqueue({ kind: 'undo', docId: 'p1_1', before: [7, 3], after: [7] });
    await box.flush();
    expect(results).toEqual([['undo', 'undo-conflict']]);
    expect(box.pending()).toHaveLength(0);
  });

  it('拒否された操作は「記録できなかった投球」に移す', async () => {
    const box = make(async () => ({ status: 'rejected', reason: 'expired' }));
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [5] });
    await box.flush();
    expect(box.pending()).toHaveLength(0);
    expect(box.failed()).toHaveLength(1);
    expect(box.failed()[0]).toMatchObject({ docId: 'p1_1', after: [5], reason: 'expired' });
  });

  it('cancel: まだ送っていない、そのドキュメントの最後の操作だけ取り消せる', async () => {
    const box = make(async () => ({ status: 'written' }));
    const a = box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [1] });
    const b = box.enqueue({ kind: 'set', docId: 'p1_1', before: [1], after: [1, 2] });
    expect(box.cancel(a.opId)).toBe(false);
    expect(box.cancel(b.opId)).toBe(true);
    expect(box.pending().map((o) => o.opId)).toEqual([a.opId]);
  });

  it('送っている最中の操作は取り消せない', async () => {
    let release;
    const box = make(() => new Promise((r) => { release = () => r({ status: 'written' }); }));
    const a = box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [1] });
    const p = box.flush();
    expect(box.cancel(a.opId)).toBe(false);
    release();
    await p;
  });

  it('件数が変わると購読者に知らせる', () => {
    const box = make(async () => ({ status: 'written' }));
    const counts = [];
    box.subscribe(() => counts.push(box.pending().length));
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [1] });
    expect(counts.at(-1)).toBe(1);
  });
});

describe('つなぎの表示（012、research.md の R1101〜R1106）', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });

  const make = (send, extra = {}) => createOutbox({ eventId: 'e1', storage, send, autoRetry: false, ...extra });
  const written = async () => ({ status: 'written' });

  it('書けたあと、displayFor は書いた値を返す。pendingFor と pending() は送信待ちだけ（FR-1101・FR-1106）', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    expect(box.displayFor('p1_1')).toEqual([7]);
    expect(box.pendingFor('p1_1')).toBeNull();
    expect(box.pending()).toHaveLength(0);
    expect(box.displayFor('p2_1')).toBeNull();
  });

  it('op を外したときの通知の中で、displayFor はすでに書いた値（巻き戻りの隙間を作らない、R1103）', async () => {
    const box = make(written);
    const seen = [];
    box.subscribe(() => seen.push(box.displayFor('p1_1')));
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    expect(seen).toEqual([[7], [7]]);
  });

  it('送信中にこの書き込みがもう届いていたら、置かない（FR-1104）', async () => {
    let box;
    box = make(async () => { box.observe('p1_1', [7]); return { status: 'written' }; });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    expect(box.displayFor('p1_1')).toBeNull();
  });

  it('送信待ちがあれば、displayFor は送信待ちのいちばん新しい値（FR-1105）', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [7], after: [7, 2] });
    expect(box.displayFor('p1_1')).toEqual([7, 2]);
  });

  it('サーバーから同じ値が届いたら終える（FR-1103）', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    let calls = 0;
    box.subscribe(() => { calls++; });
    box.observe('p1_1', [7]);
    expect(box.displayFor('p1_1')).toBeNull();
    expect(calls).toBe(1);
  });

  it('つなぎの表示は保存しない（FR-1108）', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    const again = make(written);
    expect(again.displayFor('p1_1')).toBeNull();
  });
});

describe('つなぎの表示の終え方（012、research.md の R1104〜R1106）', () => {
  let storage;
  beforeEach(() => { storage = memoryStorage(); });
  afterEach(() => { vi.useRealTimers(); });

  const make = (send, extra = {}) => createOutbox({ eventId: 'e1', storage, send, autoRetry: false, ...extra });
  const written = async () => ({ status: 'written' });

  it('続けて書けたら置き換え、前に書いた値が遅れて届いても終えない（FR-1101・FR-1103）', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [7], after: [7, 2] });
    await box.flush();
    expect(box.displayFor('p1_1')).toEqual([7, 2]);
    box.observe('p1_1', [7]);
    expect(box.displayFor('p1_1')).toEqual([7, 2]);
    box.observe('p1_1', [7, 2]);
    expect(box.displayFor('p1_1')).toBeNull();
  });

  it('この端末が書いたどの値とも違う値が届いたら終える（ほかの端末の変更）', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    let calls = 0;
    box.subscribe(() => { calls++; });
    box.observe('p1_1', [9]);
    expect(box.displayFor('p1_1')).toBeNull();
    expect(calls).toBe(1);
  });

  it('「1 つ戻す」が書けたら置き換え、戻す前の値が遅れて届いても終えない', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [7], after: [7, 2] });
    await box.flush();
    box.enqueue({ kind: 'undo', docId: 'p1_1', before: [7, 2], after: [7] });
    await box.flush();
    expect(box.displayFor('p1_1')).toEqual([7]);
    box.observe('p1_1', [7, 2]);
    expect(box.displayFor('p1_1')).toEqual([7]);
    box.observe('p1_1', [7]);
    expect(box.displayFor('p1_1')).toBeNull();
  });

  it('拒否と「1 つ戻す」の食い違いでは置かず、前からのつなぎの表示はそのまま（Edge Cases）', async () => {
    const results = [{ status: 'written' }, { status: 'rejected', reason: 'expired' }, { status: 'undo-conflict' }];
    const box = make(async () => results.shift());
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [7], after: [7, 2] });
    box.enqueue({ kind: 'undo', docId: 'p1_1', before: [7], after: [] });
    await box.flush();
    expect(box.displayFor('p1_1')).toEqual([7]);
    const fresh = make(async () => ({ status: 'rejected', reason: 'expired' }));
    fresh.enqueue({ kind: 'set', docId: 'p2_1', before: [], after: [5] });
    await fresh.flush();
    expect(fresh.displayFor('p2_1')).toBeNull();
  });

  it('最後に置いてから 30 秒で終え、置き換えるとかけ直す（R1106）', async () => {
    vi.useFakeTimers();
    const box = make(written);
    let calls = 0;
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    vi.advanceTimersByTime(20_000);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [7], after: [7, 2] });
    await box.flush();
    box.subscribe(() => { calls++; });
    vi.advanceTimersByTime(20_000);
    expect(box.displayFor('p1_1')).toEqual([7, 2]);
    vi.advanceTimersByTime(10_000);
    expect(box.displayFor('p1_1')).toBeNull();
    expect(calls).toBe(1);
  });

  it('settleMs と timers を差し替えられる', async () => {
    const timers = [];
    const box = make(written, {
      settleMs: 5,
      timers: { set: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clear: () => {} },
    });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    expect(timers.map((t) => t.ms)).toEqual([5]);
    timers[0].fn();
    expect(box.displayFor('p1_1')).toBeNull();
  });

  it('PR #22: 「1 つ戻す」が書けたとき、送信中に何も届いていなければ置き換え、戻す前の値が遅れて届いても戻らない', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [7], after: [7, 2] });
    box.enqueue({ kind: 'undo', docId: 'p1_1', before: [7, 2], after: [7] });
    await box.flush();
    expect(box.displayFor('p1_1')).toEqual([7]);
    box.observe('p1_1', [7, 2]);
    expect(box.displayFor('p1_1')).toEqual([7]);
    box.observe('p1_1', [7]);
    expect(box.displayFor('p1_1')).toBeNull();
  });

  it('PR #22: 送信中に、この書き込みとほかの端末の値が続けて届いたら、送信の成功で古い値を置かない', async () => {
    let box;
    box = make(async () => {
      box.observe('p1_1', [7]);
      box.observe('p1_1', [9], { mine: false });
      return { status: 'written' };
    });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    await box.flush();
    expect(box.displayFor('p1_1')).toBeNull();
  });

  it('PR #22: ほかの端末の更新は、この端末が前に書いた値と同じでも終える', async () => {
    const box = make(written);
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [7], after: [7, 2] });
    await box.flush();
    box.observe('p1_1', [7], { mine: false });
    expect(box.displayFor('p1_1')).toBeNull();
  });

  it('PR #22: 送信中に、つなぎの表示より前の自分の値が遅れて届いても、送信中の書き込みが届いたとはみなさない', async () => {
    let box;
    let step = 0;
    box = make(async () => {
      step++;
      if (step === 3) box.observe('p1_1', [7]);
      return { status: 'written' };
    });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [], after: [7] });
    box.enqueue({ kind: 'set', docId: 'p1_1', before: [7], after: [7, 2] });
    box.enqueue({ kind: 'undo', docId: 'p1_1', before: [7, 2], after: [7] });
    await box.flush();
    expect(box.displayFor('p1_1')).toEqual([7]);
    box.observe('p1_1', [7, 2]);
    expect(box.displayFor('p1_1')).toEqual([7]);
  });
});
