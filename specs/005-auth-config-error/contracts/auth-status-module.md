# Contract: 識別の失敗を分けるモジュールと、識別の状態

どちらも Firebase・DOM・`window` に依存しない（research.md の R403）。テストは `tests/unit/auth-errors.test.js` と
`tests/unit/auth-status.test.js`（Vitest、偽のタイマー）。実装の前に書き、失敗を確かめる。

## `src/data/auth-errors.js`

```js
/** @returns {{ kind: 'config' | 'transient' | 'unknown', cause: Cause | null }} */
export function classifyAuthError(code)

/** 確かめる所の日本語の文（帯の「詳しく」に出す）。cause が null なら、README を見るよう促す共通の文 */
export function authErrorHint(cause)
```

- 分け方は research.md の R402 の表。前方一致を含む。`code` が文字列でない・空のときは `unknown`。
- テストで必ず確かめる: 表の各行のコード（リファラーの URL が入るコードを含む）、`auth/network-request-failed`・
  `auth/too-many-requests` が `transient`、`auth/internal-error` と知らないコードが `unknown`、`undefined` が `unknown`、
  `authErrorHint` が cause ごとに空でない日本語の文を返し、設定の値（API キーなど）を含まない。

## `src/data/auth-status.js`

```js
/** タイマーは持たない。やり直しの時期は failed() が返し、src/firebase.js がタイマーをかける */
export function createAuthStatus()
export class AuthConfigError extends Error // code: 'auth-config'、authCode: 識別の失敗のコード
// 返すもの:
//   get()                  → { phase, code, cause, failures }（data-model.md）
//   subscribe(fn)          → 解除の関数。状態が変わるたびに fn(state)
//   succeeded()            → ready にする。間隔を 1 秒に戻す
//   lost()                 → ready のときだけ signing-in に戻す（識別が失われたとき）。ほかの状態では何もしない
//   failed(code)           → 失敗を記録し、次にやり直すまでのミリ秒を返す。やり直さないときは null
//   canRetry()             → config-error と ready のとき false（online の合図でやり直すかの判定）
//   waitForAuth(ready)     → ready（authReady の Promise）で解決。config-error になったら（すでになっていれば、すぐ）
//                            code 'auth-config' のエラーで失敗する
```

- `failed` の返す間隔: `transient`・`unknown` は 1000, 2000, 4000, … 最大 30000（これまでの `trySignIn` と同じ）。
  `config` は `null`。
- `unknown` は、同じコードが 3 回続いたら `phase` を `unknown-error` にする。違うコード・`transient` で数え直す。
- `firebase.js` は 1 つだけ作って `authStatus` として出す。テストは `createAuthStatus` を毎回作る。
- テストで必ず確かめる: R404 の決まり（設定の誤りで `null`・`canRetry()` が false、5 分すすめても購読が呼ばれ直さない、
  一時的な失敗の間隔、分からない失敗の 3 回目で表示、成功で消える）、`waitForAuth` がすでに config-error ならすぐ失敗、
  待っている途中で config-error になれば失敗、ready なら uid で解決。

## `src/data/admin-ops.js` の変更

- `connected(fn)` は `withDeadline(authStatus.waitForAuth(authReady).then(fn))`。
- `isConnectionError` は `auth-config` を含めない。
- `friendlyError` は `auth-config` に「アプリの設定に問題があるため保存できませんでした。画面の上の「詳しく」を見てください。」を返す。
