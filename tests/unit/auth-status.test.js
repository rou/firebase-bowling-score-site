// 識別の状態（specs/005-auth-config-error/contracts/auth-status-module.md、data-model.md の「識別の状態」）
import { describe, it, expect, vi } from 'vitest';
import { createAuthStatus } from '../../src/data/auth-status.js';

const CONFIG = 'auth/admin-restricted-operation';
const NET = 'auth/network-request-failed';
const ODD = 'auth/something-unexpected';

describe('createAuthStatus', () => {
  it('初めは signing-in', () => {
    expect(createAuthStatus().get()).toEqual({ phase: 'signing-in', code: null, cause: null, failures: 0 });
  });

  it('一時的な失敗は 1 秒から倍にして最大 30 秒でやり直す', () => {
    const s = createAuthStatus();
    const delays = Array.from({ length: 8 }, () => s.failed(NET));
    expect(delays).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000]);
    expect(s.get().phase).toBe('signing-in');
    expect(s.canRetry()).toBe(true);
  });

  it('設定の誤りはやり直さず、config-error になる', () => {
    const s = createAuthStatus();
    const fn = vi.fn();
    s.subscribe(fn);
    expect(s.failed(CONFIG)).toBeNull();
    expect(s.get()).toEqual({ phase: 'config-error', code: CONFIG, cause: 'anonymous-disabled', failures: 0 });
    expect(s.canRetry()).toBe(false);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('設定の誤りのあと、5 分たっても状態は変わらず、購読も呼ばれ直さない', () => {
    vi.useFakeTimers();
    try {
      const s = createAuthStatus();
      s.failed(CONFIG);
      const fn = vi.fn();
      s.subscribe(fn);
      vi.advanceTimersByTime(5 * 60_000);
      expect(fn).not.toHaveBeenCalled();
      expect(s.get().phase).toBe('config-error');
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('分からない失敗はやり直し、同じコードの 3 回目で unknown-error になる', () => {
    const s = createAuthStatus();
    expect(s.failed(ODD)).toBe(1000);
    expect(s.get()).toMatchObject({ phase: 'signing-in', failures: 1 });
    expect(s.failed(ODD)).toBe(2000);
    expect(s.get()).toMatchObject({ phase: 'signing-in', failures: 2 });
    expect(s.failed(ODD)).toBe(4000);
    expect(s.get()).toEqual({ phase: 'unknown-error', code: ODD, cause: null, failures: 3 });
    expect(s.canRetry()).toBe(true);
  });

  it('違うコードの分からない失敗で数え直す', () => {
    const s = createAuthStatus();
    s.failed(ODD); s.failed(ODD);
    s.failed('auth/internal-error');
    expect(s.get()).toMatchObject({ phase: 'signing-in', failures: 1, code: 'auth/internal-error' });
  });

  it('一時的な失敗が挟まると数え直し、表示も消す', () => {
    const s = createAuthStatus();
    s.failed(ODD); s.failed(ODD); s.failed(ODD);
    expect(s.get().phase).toBe('unknown-error');
    s.failed(NET);
    expect(s.get()).toMatchObject({ phase: 'signing-in', failures: 0 });
    s.failed(ODD);
    expect(s.get()).toMatchObject({ phase: 'signing-in', failures: 1 });
  });

  it('unknown-error のあとで設定の誤りになれば config-error', () => {
    const s = createAuthStatus();
    s.failed(ODD); s.failed(ODD); s.failed(ODD);
    expect(s.failed(CONFIG)).toBeNull();
    expect(s.get().phase).toBe('config-error');
  });

  it('成功で ready になり、間隔を 1 秒に戻す', () => {
    const s = createAuthStatus();
    s.failed(ODD); s.failed(ODD); s.failed(ODD);
    const fn = vi.fn();
    s.subscribe(fn);
    s.succeeded();
    expect(s.get()).toEqual({ phase: 'ready', code: null, cause: null, failures: 0 });
    expect(fn).toHaveBeenCalledWith(s.get());
    expect(s.canRetry()).toBe(false);
  });

  it('識別が済んだあとで失われたら（lost）、signing-in に戻り、またやり直せる', () => {
    const s = createAuthStatus();
    s.failed(NET); s.failed(NET);
    s.succeeded();
    const fn = vi.fn();
    s.subscribe(fn);
    s.lost();
    expect(s.get()).toEqual({ phase: 'signing-in', code: null, cause: null, failures: 0 });
    expect(s.canRetry()).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(s.failed(NET)).toBe(1000);
  });

  it('lost は config-error・signing-in・unknown-error では何もしない', () => {
    const s = createAuthStatus();
    const fn = vi.fn();
    s.subscribe(fn);
    s.lost();
    expect(s.get().phase).toBe('signing-in');
    s.failed(ODD); s.failed(ODD); s.failed(ODD);
    fn.mockClear();
    s.lost();
    expect(s.get().phase).toBe('unknown-error');
    s.failed(CONFIG);
    fn.mockClear();
    s.lost();
    expect(s.get().phase).toBe('config-error');
    expect(s.canRetry()).toBe(false);
    expect(fn).not.toHaveBeenCalled();
  });

  it('購読の解除', () => {
    const s = createAuthStatus();
    const fn = vi.fn();
    const off = s.subscribe(fn);
    off();
    s.failed(CONFIG);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('waitForAuth', () => {
  /** 外から解決できる promise */
  function deferred() {
    let resolve;
    const promise = new Promise((res) => { resolve = res; });
    return { promise, resolve };
  }

  it('識別が済めば uid で解決する', async () => {
    const s = createAuthStatus();
    const ready = deferred();
    const p = s.waitForAuth(ready.promise);
    ready.resolve('uid-1');
    await expect(p).resolves.toBe('uid-1');
  });

  it('すでに config-error ならすぐ auth-config で失敗する', async () => {
    const s = createAuthStatus();
    s.failed(CONFIG);
    await expect(s.waitForAuth(new Promise(() => {}))).rejects.toMatchObject({ code: 'auth-config' });
  });

  it('待っている途中で config-error になれば失敗する', async () => {
    const s = createAuthStatus();
    const p = s.waitForAuth(new Promise(() => {}));
    s.failed(CONFIG);
    await expect(p).rejects.toMatchObject({ code: 'auth-config' });
  });

  it('unknown-error の間は待ち続ける（失敗させない）', async () => {
    const s = createAuthStatus();
    const ready = deferred();
    const p = s.waitForAuth(ready.promise);
    s.failed(ODD); s.failed(ODD); s.failed(ODD);
    ready.resolve('uid-2');
    await expect(p).resolves.toBe('uid-2');
  });

  it('解決したあとは購読を外す', async () => {
    const s = createAuthStatus();
    const p = s.waitForAuth(Promise.resolve('uid-3'));
    await p;
    s.failed(CONFIG); // 未処理の拒否にならない
    expect(s.get().phase).toBe('config-error');
  });
});
