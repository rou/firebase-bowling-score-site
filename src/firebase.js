// Firebase の初期化（research.md の R4・R5）。Firebase に触れるのは src/data/ とこのファイルだけ。
import { initializeApp } from 'firebase/app';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';
import { firebaseConfigFrom, usesEmulator } from './firebase-config.js';
import { authStatus } from './data/auth-status.js';

// 本番の値は VITE_FIREBASE_* の環境変数で渡す。Emulator につなぐときは、つねに demo プロジェクトになる（003 の R203）。
const config = firebaseConfigFrom(import.meta.env);

export const usingEmulator = usesEmulator(import.meta.env);

export const app = initializeApp(config);

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

export const auth = getAuth(app);

if (usingEmulator) {
  connectFirestoreEmulator(db, '127.0.0.1', 8280);
  connectAuthEmulator(auth, 'http://127.0.0.1:9199', { disableWarnings: true });
}

let resolveReady;
/** 匿名認証が済んだら uid で解決する（FR-035）。2 回目からはオフラインでも保存済みの uid で解決する */
export const authReady = new Promise((resolve) => { resolveReady = resolve; });

let signingIn = false;
let retryTimer = null;
async function trySignIn() {
  if (signingIn || auth.currentUser || !authStatus.canRetry()) return;
  signingIn = true;
  try {
    await signInAnonymously(auth);
  } catch (err) {
    // 一時的な失敗（オフラインなど）と分からない失敗は、間隔を伸ばしながら自動でやり直す（online イベントでもやり直す）。
    // 設定の誤りはやり直さない。ページを読み込み直したときだけ、もう一度試す（005 の R404）
    const delay = authStatus.failed(err?.code);
    if (delay === null) {
      console.warn('匿名認証に失敗しました。設定の誤りのため、やり直しません。', err?.code ?? err);
    } else {
      console.warn('匿名認証に失敗しました。やり直します。', err?.code ?? err);
      if (!retryTimer) retryTimer = setTimeout(() => { retryTimer = null; trySignIn(); }, delay);
    }
  } finally {
    signingIn = false;
  }
}

onAuthStateChanged(auth, (user) => {
  if (user) {
    authStatus.succeeded();
    resolveReady(user.uid);
  } else {
    // 済んだあとで失われたとき（セッションが無効になった、別のタブでサイトのデータが消された、など）も、もう一度識別する
    authStatus.lost();
    trySignIn();
  }
});

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { if (!auth.currentUser && authStatus.canRetry()) trySignIn(); });
}

/** @returns {string | null} */
export function currentUid() {
  return auth.currentUser ? auth.currentUser.uid : null;
}
