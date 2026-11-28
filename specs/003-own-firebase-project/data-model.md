# Data Model: だれでも自分の Firebase プロジェクトで動かせるようにする

Firestore と localStorage のデータの形は変えない（001 の [data-model.md](../001-bowling-score-sharing/data-model.md)）。
この機能で扱うのは、手元とリポジトリに置く設定だけ。

## 設定の置き場所

| 設定 | ファイル | リポジトリ | だれのもの | 作り方 |
|---|---|---|---|---|
| デプロイ先の指定 | `.firebaserc` | **管理しない**（R201） | 使う人ごと | `npx firebase use --add` |
| 接続の設定（本番） | `.env.production.local` | 管理しない（`.env*` で除外済み） | 使う人ごと | 手で書く |
| 接続の設定の雛形 | `.env.example` | 管理する | 共通 | 値を空にした例 |
| 開発用の専用のプロジェクト | `package.json` のスクリプト、`playwright.config.js`、`src/firebase-config.js` | 管理する | 共通 | `demo-bowling` に固定 |
| Hosting・ルール・Emulator の設定 | `firebase.json` | 管理する | 共通 | 変更は `predeploy` を足すだけ（R205） |

## 接続の設定（4 項目）

| 項目 | 例 | 確かめること（`findDeployProblems`、R204） |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | `AIza...` | 空でない |
| `VITE_FIREBASE_AUTH_DOMAIN` | `<ID>.firebaseapp.com` | 空でない |
| `VITE_FIREBASE_PROJECT_ID` | `<ID>` | 空でない。`demo-` で始まらない。デプロイ先が分かるときは、その ID と同じ |
| `VITE_FIREBASE_APP_ID` | `1:...:web:...` | 空でない |
| `VITE_USE_EMULATOR` | （書かない） | 公開用のビルドでは `1` であってはならない |

値は秘密ではない（憲章 VII: API キー以外の秘密をクライアントに置かない。この値はブラウザに配られる）。

## ビルドのモードと接続先

| 動かし方 | モード | 接続先 | 確かめ（R204） |
|---|---|---|---|
| `npm run dev` | development | Emulator（demo に固定、R203） | しない |
| 画面のテストの開発サーバー | development | Emulator（demo） | しない |
| 画面のテストの本番ビルド | `e2e` | Emulator（demo） | しない（R206） |
| `npm run build`、`firebase deploy` の `predeploy` | production | 本番のプロジェクト | する |
