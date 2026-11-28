# ボウリングスコア共有アプリ

複数の家族でボウリングに行くときに、スコアを入力・共有する Web アプリです。
会場のスコアが手書きでも、点数の計算とランキングの集計をこのアプリが行います。

> **開発の状況**: 機能はすべて実装し、自動のテスト（ユニット・セキュリティルール・画面）は通っています。
> 本物のスマホとタブレットでの確認と、本番環境へのデプロイはまだです。

## できること

- **イベントの作成と共有**: 幹事がメンバー・家族・レーン・ハンデを登録し、参加用の URL と QR コードを配ります。
  レーン数が当日に決まっても、その場で割り当てを変えられます。
- **レーンでの入力**: 大きなボタン（0〜9、X / /、1 つ戻す）で、1 投を 1 タップで入力します。
  ありえないピン数のボタンは押せず、フレームが終わると自動で次の人に移ります。
- **スコア表**: 各自のスマホで、全員のスコア（フレームごとの記号と累計点）を見られます。
- **ランキング**: ゲームごとの個人と家族別、通算の家族別のランキングを、ハンデ込みで見られます。
  ほかのレーンの入力も、数秒で反映されます。
- **オフライン**: 電波が切れても入力を続けられ、通信が戻ると自動で同期します。
- **ログイン不要**: アカウントの登録は要りません。参加用 URL を知っている人だけが見られます。

対象外: 機械式スコアとの連携、アカウント登録、決済、複数イベントの履歴の分析。

## 技術構成

| 項目 | 使うもの |
|---|---|
| ホスティング | Firebase Hosting |
| データ | Cloud Firestore（オフラインキャッシュを有効にする） |
| 認証 | Firebase 匿名認証 |
| フロント | 素の JavaScript と ES Modules（UI フレームワークは使わない）、ビルドは Vite |
| テスト | Vitest（スコア計算）、Firebase Emulator と `@firebase/rules-unit-testing`（セキュリティルール）、Playwright（画面） |

Firebase の無料の Spark プランの範囲で動かします。

## ドキュメント

| ファイル | 内容 |
|---|---|
| [憲章](.specify/memory/constitution.md) | このプロジェクトで守る原則 |
| [仕様](specs/001-bowling-score-sharing/spec.md) | ユーザーストーリー、要件、成功の基準 |
| [実装計画](specs/001-bowling-score-sharing/plan.md) | 技術構成とソースの構成 |
| [設計の決定](specs/001-bowling-score-sharing/research.md) | 決めたことと、その理由 |
| [データモデル](specs/001-bowling-score-sharing/data-model.md) | Firestore のデータの形 |
| [契約](specs/001-bowling-score-sharing/contracts/) | 計算モジュール、セキュリティルール、画面の決まり |
| [タスク](specs/001-bowling-score-sharing/tasks.md) | 実装のタスクの一覧 |
| [動作確認の手順](specs/001-bowling-score-sharing/quickstart.md) | テストと手動での確認の手順 |
| [試作版](prototype/bowling.html) | 1 つの HTML で動く試作版。計算と入力画面の元になったもの |

仕様と計画は [Spec Kit](https://github.com/github/spec-kit) で作っています。

## 開発

### 必要なもの

- Node.js
- Java 21 以上（Firebase Emulator を動かすため）
- Firebase プロジェクト（Firestore と匿名認証を有効にしたもの。本番環境に出すときだけ必要）

### 準備

```bash
npm install
npx playwright install webkit
```

### よく使うコマンド

```bash
npm run emulators    # Emulator を起動する（Firestore: 8280、Auth: 9199）
npm run dev          # 開発サーバーを起動する（http://127.0.0.1:5173、Emulator につなぐ）
npm run test:unit    # スコア計算などのユニットテスト
npm run test:rules   # セキュリティルールのテスト（Emulator で動く）
npm run test:e2e     # 画面のテスト（iPhone SE、iPad 縦、iPad 横、幅 360px・768px）
npm run build        # dist/ にビルドする
```

### デプロイ

Firebase プロジェクトの準備（匿名認証と Firestore の有効化、設定の値）は、
[動作確認の手順](specs/001-bowling-score-sharing/quickstart.md)の「5. デプロイ」を参照してください。

```bash
npm run build
npx firebase deploy --only hosting,firestore:rules
```
