# Contract: 接続の設定と公開前の確かめ

## `src/firebase-config.js`（R203）

DOM・Firebase・時刻に依存しない純粋な関数。

```js
export const REQUIRED_ENV_KEYS; // ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID']
export const DEMO_PROJECT_ID;   // 'demo-bowling'

/** @returns {boolean} DEV が true、または VITE_USE_EMULATOR が '1' */
export function usesEmulator(env);

/** @returns {{ apiKey, authDomain, projectId, appId }} Emulator のときは env を見ずに demo の値 */
export function firebaseConfigFrom(env);
```

| 入力 | 結果 |
|---|---|
| `{ DEV: true, VITE_FIREBASE_PROJECT_ID: 'my-app' }` | `projectId: 'demo-bowling'`（env の値は使わない） |
| `{ DEV: false, VITE_USE_EMULATOR: '1', ...本番の値 }` | demo の値 |
| `{ DEV: false, ...本番の 4 項目 }` | 本番の値をそのまま |

## `scripts/deploy-check.js`（R204）

```js
/**
 * @param {Record<string, string|undefined>} env   loadEnv で読んだ値
 * @param {{ deployProject?: string, devBuild?: boolean }} options
 *   deployProject: GCLOUD_PROJECT（predeploy のときだけある）
 *   devBuild: 開発用のビルドか（Vite の config.env.DEV）。省略は false
 * @returns {string[]} 問題ごとの日本語の文。空なら問題なし
 */
export function findDeployProblems(env, options);
```

| 入力 | 返す文（の要旨） |
|---|---|
| 4 項目がそろい、`VITE_USE_EMULATOR` なし | `[]` |
| `VITE_FIREBASE_APP_ID` が無い | 「`VITE_FIREBASE_APP_ID` がありません」 |
| 4 項目すべて無い | 4 項目の名前をすべて挙げる（1 つの文でも、項目ごとでもよい） |
| 空白だけの値 | 無いのと同じに扱う |
| `VITE_USE_EMULATOR: '1'` | 「開発用の環境につなぐ設定（`VITE_USE_EMULATOR`）を外してください」 |
| `VITE_FIREBASE_PROJECT_ID: 'demo-bowling'` | 「Emulator 専用の ID です。自分のプロジェクトの ID を書いてください」 |
| `deployProject: 'a'`、`VITE_FIREBASE_PROJECT_ID: 'b'` | 「デプロイ先（a）と接続の設定（b）が違います」 |
| `devBuild: true`（4 項目はそろっている） | 「開発用のビルドになっています（`NODE_ENV=development`）」 |
| 複数の問題 | すべて返す |

## `vite.config.js` のプラグイン

- `apply: 'build'`。`mode === 'e2e'` のときは何もしない。
- `loadEnv(mode, root, 'VITE_')`、`process.env.GCLOUD_PROJECT`、`config.env.DEV === true` を `findDeployProblems` に渡す。
- 問題があれば、各文と「手順: README の『自分の Firebase プロジェクトで動かす』」を並べた Error を投げ、ビルドを止める
  （終了コードは 0 以外。`predeploy` から動いていれば、デプロイも止まる）。
