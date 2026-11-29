// 識別（匿名認証）の状態と、やり直しの決まり（specs/005-auth-config-error/contracts/auth-status-module.md、
// data-model.md の「識別の状態」、research.md の R404・R405）。Firebase と DOM に依存しない。
import { classifyAuthError } from './auth-errors.js';

const FIRST_DELAY_MS = 1000;
const MAX_DELAY_MS = 30_000;
/** 分からない失敗を表示するまでの、同じコードの続いた回数（spec の FR-411） */
const UNKNOWN_SHOW_AFTER = 3;

export class AuthConfigError extends Error {
  /** @param {string | null} code 識別の失敗のコード */
  constructor(code) {
    super('アプリの設定に問題があるため保存できませんでした。画面の上の「詳しく」を見てください。');
    this.name = 'AuthConfigError';
    this.code = 'auth-config';
    this.authCode = code;
  }
}

/**
 * @typedef {{ phase: 'signing-in' | 'ready' | 'config-error' | 'unknown-error', code: string | null,
 *   cause: import('./auth-errors.js').Cause | null, failures: number }} AuthState
 */

export function createAuthStatus() {
  /** @type {AuthState} */
  let state = { phase: 'signing-in', code: null, cause: null, failures: 0 };
  let delay = FIRST_DELAY_MS;
  const listeners = new Set();

  const set = (next) => {
    state = next;
    for (const fn of [...listeners]) fn(state);
  };

  const nextDelay = () => {
    const d = delay;
    delay = Math.min(delay * 2, MAX_DELAY_MS);
    return d;
  };

  const api = {
    /** @returns {AuthState} */
    get: () => state,

    /** @param {(s: AuthState) => void} fn */
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    succeeded() {
      delay = FIRST_DELAY_MS;
      set({ phase: 'ready', code: null, cause: null, failures: 0 });
    },

    /**
     * 識別が済んだあとで失われた（onAuthStateChanged が null を知らせた）。ready のときだけ signing-in に戻し、
     * またやり直せるようにする。設定の誤りなどでは何もしない
     */
    lost() {
      if (state.phase !== 'ready') return;
      delay = FIRST_DELAY_MS;
      set({ phase: 'signing-in', code: null, cause: null, failures: 0 });
    },

    /**
     * 失敗を記録し、次にやり直すまでのミリ秒を返す。やり直さないときは null
     * @param {unknown} code
     * @returns {number | null}
     */
    failed(code) {
      if (state.phase === 'ready' || state.phase === 'config-error') return null;
      const { kind, cause } = classifyAuthError(code);
      const c = typeof code === 'string' && code ? code : null;
      if (kind === 'config') {
        set({ phase: 'config-error', code: c, cause, failures: 0 });
        return null;
      }
      if (kind === 'transient') {
        set({ phase: 'signing-in', code: c, cause: null, failures: 0 });
        return nextDelay();
      }
      const failures = state.failures > 0 && state.code === c ? state.failures + 1 : 1;
      set({ phase: failures >= UNKNOWN_SHOW_AFTER ? 'unknown-error' : 'signing-in', code: c, cause: null, failures });
      return nextDelay();
    },

    /** online の合図などで、やり直してよいか */
    canRetry: () => state.phase === 'signing-in' || state.phase === 'unknown-error',

    /**
     * 識別が済むのを待つ。設定の誤りで止まったら（すでに止まっていれば、すぐ）AuthConfigError で失敗する
     * @template T
     * @param {Promise<T>} ready
     * @returns {Promise<T>}
     */
    waitForAuth(ready) {
      if (state.phase === 'config-error') return Promise.reject(new AuthConfigError(state.code));
      let off = () => {};
      const stopped = new Promise((_, reject) => {
        off = api.subscribe((s) => { if (s.phase === 'config-error') reject(new AuthConfigError(s.code)); });
      });
      return Promise.race([ready, stopped]).finally(() => off());
    },
  };
  return api;
}

/** アプリで 1 つだけの識別の状態。src/firebase.js が結果を渡し、状態の帯と幹事の操作が参照する */
export const authStatus = createAuthStatus();
