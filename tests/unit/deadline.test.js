// withDeadline（specs/002-connection-wait-feedback/contracts/deadline-module.md）
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { withDeadline, ConnectionTimeoutError, CONNECTION_DEADLINE_MS } from '../../src/data/deadline.js';

/** 外から解決・失敗させられる promise */
function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

describe('withDeadline', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('上限は 10 秒', () => {
    expect(CONNECTION_DEADLINE_MS).toBe(10_000);
  });

  it('期限内に解決したら、同じ値で解決する', async () => {
    const d = deferred();
    const p = withDeadline(d.promise, 1000);
    await vi.advanceTimersByTimeAsync(500);
    d.resolve('ok');
    await expect(p).resolves.toBe('ok');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('期限内に失敗したら、同じエラーで失敗する（置き換えない）', async () => {
    const d = deferred();
    const p = withDeadline(d.promise, 1000);
    const err = Object.assign(new Error('denied'), { code: 'permission-denied' });
    d.reject(err);
    await expect(p).rejects.toBe(err);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('期限までに決まらなければ ConnectionTimeoutError で失敗する', async () => {
    const d = deferred();
    const p = withDeadline(d.promise, 1000);
    const check = expect(p).rejects.toBeInstanceOf(ConnectionTimeoutError);
    await vi.advanceTimersByTimeAsync(1000);
    await check;
    await p.catch((e) => {
      expect(e.code).toBe('timeout');
      expect(e.message).toBe('通信できないため保存できませんでした。電波の良い場所でもう一度お試しください。');
    });
  });

  it('既定の上限は CONNECTION_DEADLINE_MS', async () => {
    const p = withDeadline(new Promise(() => {}));
    let settled = false;
    p.catch(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(CONNECTION_DEADLINE_MS - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBe(true);
  });

  it('期限のあとで元の promise が失敗しても、未処理の拒否にならない', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const d = deferred();
      const p = withDeadline(d.promise, 1000);
      p.catch(() => {});
      await vi.advanceTimersByTimeAsync(1000);
      d.reject(new Error('late'));
      vi.useRealTimers();
      await new Promise((r) => setTimeout(r, 10));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });

  it('期限のあとで元の promise が解決しても、結果は変わらない', async () => {
    const d = deferred();
    const p = withDeadline(d.promise, 1000);
    const check = expect(p).rejects.toBeInstanceOf(ConnectionTimeoutError);
    await vi.advanceTimersByTimeAsync(1000);
    d.resolve('late');
    await check;
    expect(vi.getTimerCount()).toBe(0);
  });
});
