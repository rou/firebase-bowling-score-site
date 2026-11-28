// Firebase の初期化（research.md の R4・R5）。Firebase に触れるのは src/data/ とこのファイルだけ。
import { initializeApp } from 'firebase/app';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';

const env = import.meta.env;

// 本番の値は VITE_FIREBASE_* の環境変数で渡す。無いときは Emulator 用の demo プロジェクトになる。
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'demo-api-key',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'demo-bowling.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'demo-bowling',
  appId: env.VITE_FIREBASE_APP_ID || 'demo-app-id',
};

export const usingEmulator = env.DEV || env.VITE_USE_EMULATOR === '1';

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
let retryDelay = 1000;
let retryTimer = null;
async function trySignIn() {
  if (signingIn || auth.currentUser) return;
  signingIn = true;
  try {
    await signInAnonymously(auth);
    retryDelay = 1000;
  } catch (err) {
    // オフラインなどで失敗した。間隔を伸ばしながら自動でやり直す（online イベントでもやり直す）
    console.warn('匿名認証に失敗しました。やり直します。', err?.code ?? err);
    if (!retryTimer) {
      retryTimer = setTimeout(() => { retryTimer = null; trySignIn(); }, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 30_000);
    }
  } finally {
    signingIn = false;
  }
}

onAuthStateChanged(auth, (user) => {
  if (user) resolveReady(user.uid);
  else trySignIn();
});

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { if (!auth.currentUser) trySignIn(); });
}

/** @returns {string | null} */
export function currentUid() {
  return auth.currentUser ? auth.currentUser.uid : null;
}
