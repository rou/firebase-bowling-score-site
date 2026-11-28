// 接続の設定を組み立てる純粋な関数（003 の research.md の R203）。DOM・Firebase に依存しない。

/** 公開用のビルドで必要な接続の設定（003 の data-model.md の「接続の設定（4 項目）」） */
export const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
];

/** Emulator 専用のプロジェクト。demo- で始まる ID は本物のサービスにつながらない */
export const DEMO_PROJECT_ID = 'demo-bowling';

const DEMO_CONFIG = Object.freeze({
  apiKey: 'demo-api-key',
  authDomain: `${DEMO_PROJECT_ID}.firebaseapp.com`,
  projectId: DEMO_PROJECT_ID,
  appId: 'demo-app-id',
});

/** 開発サーバー、または VITE_USE_EMULATOR=1 のビルドなら Emulator につなぐ */
export function usesEmulator(env) {
  return env.DEV === true || env.VITE_USE_EMULATOR === '1';
}

/**
 * Emulator につなぐときは、手元の .env の値にかかわらず demo の値を返す（FR-204）。
 * そうでないときは VITE_FIREBASE_* の値を返す。値が欠けていないかは、ビルドのとき scripts/deploy-check.js が確かめる。
 */
export function firebaseConfigFrom(env) {
  if (usesEmulator(env)) return { ...DEMO_CONFIG };
  return {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  };
}
