// 識別（匿名認証）の失敗を、エラーのコードで分ける（specs/005-auth-config-error/research.md の R401・R402）。
// Firebase と DOM に依存しない。

/** @typedef {'anonymous-disabled' | 'auth-not-started' | 'api-key' | 'api-key-restricted' | 'domain'} Cause */

/** 設定の誤り。コードの頭（前方一致）と確かめる所。リファラーや API の名前がコードに入るので前方一致にする */
const CONFIG_PREFIXES = /** @type {[string, Cause][]} */ ([
  ['auth/admin-restricted-operation', 'anonymous-disabled'],
  ['auth/operation-not-allowed', 'anonymous-disabled'],
  ['auth/configuration-not-found', 'auth-not-started'],
  ['auth/invalid-api-key', 'api-key'],
  ['auth/api-key-not-valid', 'api-key'],
  ['auth/api-key-expired', 'api-key'],
  ['auth/requests-from-referer-', 'api-key-restricted'],
  ['auth/requests-to-this-api-', 'api-key-restricted'],
  ['auth/api-key-service-blocked', 'api-key-restricted'],
  ['auth/identity-toolkit-api-has-not-been-used', 'api-key-restricted'],
  ['auth/unauthorized-domain', 'domain'],
]);

/** 一時的な失敗（通信できない、要求が多すぎる） */
const TRANSIENT = new Set(['auth/network-request-failed', 'auth/too-many-requests', 'auth/timeout']);

/**
 * @param {unknown} code `err.code`（`auth/...`）
 * @returns {{ kind: 'config' | 'transient' | 'unknown', cause: Cause | null }}
 */
export function classifyAuthError(code) {
  if (typeof code !== 'string' || code === '') return { kind: 'unknown', cause: null };
  if (TRANSIENT.has(code)) return { kind: 'transient', cause: null };
  for (const [prefix, cause] of CONFIG_PREFIXES) {
    if (code.startsWith(prefix)) return { kind: 'config', cause };
  }
  return { kind: 'unknown', cause: null };
}

const HINTS = {
  'anonymous-disabled': 'Firebase コンソールの「Authentication」→「ログイン方法」で「匿名」を有効にしてください。',
  'auth-not-started': 'Firebase コンソールの「Authentication」を開いて「始める」を押し、「ログイン方法」で「匿名」を有効にしてください。',
  'api-key': '接続の設定の VITE_FIREBASE_API_KEY が正しいか、4 つの値（VITE_FIREBASE_*）が同じプロジェクトの「マイアプリ」から写したものかを確かめ、ビルドとデプロイをやり直してください。',
  'api-key-restricted': 'Google Cloud の「API とサービス」→「認証情報」で、API キーの制限を確かめてください。デプロイ先のドメインと、Identity Toolkit API・Token Service API・Cloud Firestore API を許す必要があります。',
  domain: 'Firebase コンソールの「Authentication」→「設定」→「承認済みドメイン」に、デプロイ先のドメインがあるかを確かめてください。',
};

const UNKNOWN_HINT = '端末を識別できない理由が分かりません。README の「識別に失敗したとき」で、下のエラーのコードを確かめてください。';

/**
 * 帯の「詳しく」に出す、確かめる所の文。設定の値は含めない（spec の FR-405）
 * @param {Cause | null} cause
 */
export function authErrorHint(cause) {
  return (cause && HINTS[cause]) || UNKNOWN_HINT;
}
