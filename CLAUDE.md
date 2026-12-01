# CLAUDE.md

このリポジトリで作業するエージェント向けの指示。グローバルの `~/.claude/CLAUDE.md` に加えて適用する。

## プロジェクト

複数家族（10 人前後）でボウリングに行くときに使う、スコア共有の Web アプリ。会場のスコアは手書きなので、
点数の計算と集計をこのアプリで行う。入力はレーンに置いた端末で行い、閲覧は各自のスマホで行う。

**現在の状態**: `specs/001-bowling-score-sharing/` と `specs/002-connection-wait-feedback/`（通信できないときに
幹事の操作が止まったままになる不具合の修正）を実装済み。`specs/003-own-firebase-project/`（OSS として、だれでも
自分の Firebase プロジェクトで動かせるようにする）も実装済み。`specs/004-coderabbit-review/`（PR に CodeRabbit の
日本語のレビューを自動で付ける。設定は `.coderabbit.yaml`）も実装済み。`specs/005-auth-config-error/`（匿名認証が設定の誤りで
失敗したとき、やり直し続けず、状態の帯に理由を出す。Issue #4）も実装済み。`specs/006-checklist-auto-approve/`（spec-loop のカスタムのチェックリストを、エージェントの判定で
`[x]` にする。Issue #9）も実装済み。`specs/007-compact-header/`（上部のナビゲーションを 2 つにし、「幹事」「参加用 QR」をフッターへ、
ゲームの切り替えを番号だけに。Issue #13）も実装済み。`specs/008-project-status-sync/`（loop 系のスキルが、節目ごとに Issue そのものの
Status を In progress・In review に進める。Issue #8）も実装済み。`specs/009-admin-null-text/`（画面の中身の入れ替えを `setChildren()` に揃え、
幹事画面などに「null」の文字が出ないようにする。Issue #11）も実装済み。`specs/010-keypad-mark-labels/`（入力パッドとスコア表の
ストライク・スペアを、形で見分けられる絵（星・三角）にし、ボタンに名前、表の下に凡例を出す。Issue #12。憲章 2.2.0）も実装済み。
`specs/011-strike-mark-black/`（ストライクの絵を手書きの記録用紙の形（左右の 2 つの三角）にし、印を赤ではなく文字の色にし、
入力パッドのまとめたボタンを 0〜9 と同じ見た目にする。Issue #19）も実装済み。`specs/012-settle-written-rolls/`（送信が成功してから
サーバーの値が届くまでの一瞬に表示が前に戻り、すばやく続けた入力が無視されたり直前の投球を消したりしていたのを、送り終えた値を
表示に重ねて直す。Issue #21）も実装済み。これで、すばやく続けて入力する画面のテスト（`input-lane` など）が、まれに落ちていたのも直った
（直す前は 72 回中 4 回、直したあとは 1080 回中 0 回。012 の loop-log.md）。全体の画面のテストは 8 分ほどかかる。
`specs/013-keep-keypad-buttons/`（入力パッドのボタンを押してから離すまでの間に描き直されると、押したボタンが置き換わって
入力が消えていたのを、入力画面の入力パッドを作り直さない形にして直す。Issue #23）も実装済み。
残りは、001 の tasks.md の T071（読み書きの回数の実測）、T072（本物の端末での確認）、T073（作者の本番のプロジェクトの
準備とデプロイ。README の「自分の Firebase プロジェクトで動かす」に従う）、002 の tasks.md の T016（手での確認）と、
004 の tasks.md の T005・T006・T008（PR での確認）と、005 の tasks.md の T019（帯の見た目の手での確認）と、
006 の tasks.md の T013（次の spec-loop と impl-loop での確認）と、007 の tasks.md の T020（手での確認）と、008 の tasks.md の
T019・T020（次の spec-loop と impl-loop での確認）と、009 の tasks.md の T015（手での確認）と、010 の tasks.md の T023（手での確認）と、011 の tasks.md の T012（手での確認）と、012 の tasks.md の T017（手での確認）と、013 の tasks.md の T016（本物の端末での手での確認）。
005 の T016（本番の識別の失敗）は、匿名ログインを有効にして直した（原因は research.md の R408）。
新しい作業は `main` から機能ごとのブランチを切って行う。

## まず読むもの

| ファイル | 内容 |
|---|---|
| `.specify/memory/constitution.md` | **憲章（最優先）**。仕様・計画・コードは、これに反してはならない |
| `specs/001-bowling-score-sharing/spec.md` | 仕様（何を作るか）。Clarifications に、利用者が決めたことが残っている |
| `specs/001-bowling-score-sharing/plan.md` | 技術構成、憲章のチェック、ソースの構成 |
| `specs/001-bowling-score-sharing/research.md` | 設計の決定とその理由（R1〜R17） |
| `specs/001-bowling-score-sharing/data-model.md` | Firestore と localStorage のデータの形。**フィールドの制約はここが正** |
| `specs/001-bowling-score-sharing/contracts/` | 計算モジュールの関数、セキュリティルールの許可と拒否、画面の決まり |
| `specs/001-bowling-score-sharing/tasks.md` | 実装のタスク（T001〜T073） |
| `prototype/bowling.html` | 参考の試作版。計算と入力画面の考え方の元。**変更しない** |

## 進め方（Spec Kit）

- コマンドはハイフン区切り: `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` →
  `/speckit-analyze` → `/speckit-implement`
- まとめて回すスキル（利用者が起動する。進み具合は `FEATURE_DIR/loop-log.md`、終わりは PushNotification で通知）:
  - `/spec-loop <Issue 番号>`: `main` からブランチを切り、specify → clarify → plan → checklist → tasks → analyze。
    clarify と analyze は High 0 件・Medium 1 件以下まで繰り返す。質問は毎回利用者に聞く。カスタムのチェックリストは、
    エージェントが照合して `[x]` にする（起動を承認の委任とみなす。判定と根拠は `loop-log.md`）。push はしない。
    ブランチを切ったら、Issue そのものの Status を In progress にする（`.claude/skills/spec-loop/issue-status.mjs`。変えられなくても続ける）。
  - `/impl-loop`: implement → converge（同じ基準まで）→ DRAFT の PR → CodeRabbit のレビューと対応を未対応 0 件まで
    （最大 5 往復）。PR を Ready にする・マージ・デプロイはしない。
    DRAFT の PR を新しく作ったら、Issue の Status を In review にする（同じスクリプト）。終わりの結果は `loop-log.md` に書かず、PR のコメントに書く。
- 仕様や計画を変えるときは、spec.md・plan.md・tasks.md・data-model.md の食い違いを残さない。
  変えたあとは `/speckit-analyze` で確かめる。
- 憲章を変えるときは `/speckit-constitution` を使う。バージョン、改定履歴、Sync Impact Report を更新する。

## 守ること（憲章の要点）

- **保存するのは `rolls` だけ**: 投球ごとのピン数の配列を保存し、点数・合計・順位はデータベースに保存しない。
  表示するたびに計算する。
- **スコア計算は純粋関数**: `src/score/` は DOM・Firebase・時刻に依存させない。テストを先に書き、失敗を確かめてから
  実装する。ストライク、スペア、10 フレーム目、300 点、0 点のテストは必須。
- **オフラインでも入力を失わない**: 書き込みはすべて `runTransaction` で行う。トランザクションはオフラインでは
  失敗するので、オフライン中の操作は端末内の送信待ちリスト（`localStorage`）に貯め、通信が戻ったら自動で送る
  （research.md の R1・R2）。
- **UI フレームワークは使わない**: 素の JavaScript と ES Modules で書く。実行時の依存は `firebase` と QR コードの
  ライブラリだけ。新しい依存を入れる前に利用者に確かめ、理由を plan.md に書く。
- **ライセンス**: リポジトリは MIT（`LICENSE`、Copyright (c) 2026 rou）。実行時の依存を足すときは、MIT と両立する
  ライセンス（MIT・Apache-2.0・BSD・ISC など）か確かめる。公開する成果物には、依存の著作権の表示を残す
  （`vite.config.js` の `build.license` と `comments.legal`、`public/licenses/Apache-2.0.txt`。003 の FR-212）。
- **無料の Spark プランで動かす**: Cloud Functions などの有料機能は使わない。読み書きの回数を増やす変更では、
  research.md の R15 の見込みを更新する。
- **安全性**: 書き込みには匿名認証が必要。セキュリティルールは型・長さ・範囲・書き込み期限（`writableUntil`）を
  確かめる。ルールを変えたら、Emulator のテスト（許可と拒否の両方）を足す。
- **スマホ優先**: 幅 360px を基準にし、ページ全体を横にずらさない。スコア表は、名前と合計の列を固定して、
  表の中だけで横にスクロールさせる。タップ領域は 44px 以上、本文は 16px 以上（ボタンの中など、意味がほかでも伝わる補助の
  文字は 12px 以上。憲章 2.2.0）。
- **日本語の UI**: 文言はすべて日本語。ライトとダークの両方で読めるようにし、色だけで情報を伝えない
  （ストライク・スペアは X・/ の記号か、形で見分けられる絵で示す。憲章 2.2.0）。

## 実装で気をつけること

- 画面は `src/ui/dom.js` の `el()` で組み立てる。文字列はテキストとして入るので、`innerHTML` は使わない
  （QR コードの SVG だけが例外）。
- 要素の中身を入れ替えるときは、`replaceChildren` を直接呼ばず `src/ui/dom.js` の `setChildren()` を使う。`el()` と同じ
  決まりで `null`・`undefined`・`false` を飛ばす（直接呼ぶと「null」の文字が出る。009 の Issue #11）。
- 入力画面の入力パッドは `src/ui/components/keypad.js` の `createKeypad()` で 1 回だけ作り、描き直しでは `update()` で今の状態を
  今の要素に書く（状態の計算は純粋な関数 `keypadState()`）。入力画面の `render` は、入力パッドとその祖先を DOM から外さず、変わる所
  だけを入れ替える（押してから離すまでの間にボタンが外れると click が出ず、投球が消える。013 の Issue #23）。
  幹事の修正の画面は、作り直す形の `keypad()` のまま。
- ストライク・スペアの絵は `src/ui/components/mark-icon.js` の `markIcon()` で描く（`createElementNS`、`innerHTML` は使わない）。
  絵の種類を替えるときは、要素を替えずに `setMarkKind()` を使う（押している途中の絵が消えないように。013）。
  ストライクは左右の 2 つの三角、スペアは右下の三角。色は置かれた場所の文字の色（赤にしない。011）。
  スコア表の記号は `frameMarks` のまま `X`・`/` で、画面の部品が絵に置き換える。画面のテストは文字ではなく `data-mark` で確かめる（010）。
- 送信待ちリスト（`src/data/outbox.js`）は Firebase に依存しない形にしてあり、送る処理は `firestore-sender.js` にある。
  画面に出す値は `displayFor()`（送信待ち → 送り終えたがサーバーから届いていない「つなぎの表示」）、「送信待ち」かどうかは
  `pendingFor()`（送信待ちだけ）で見分ける。サーバーで確定した更新が届いたことは、`session.js` が `outbox.observe(docId, version)` で知らせる
  （トランザクションの書き込みは手元のキャッシュに先に入らないので、書けてから届くまで表示が戻らないように。012 の Issue #21）。
  どの更新が新しいかは、値の並びではなく `updatedAt` の版（`event-store.js` の `versionOf`）で比べる。版はミリ秒の精度で同じになりうるので、同じ版の更新では終えない（前の状態に戻さない側。最悪でも 30 秒で終わる）。`firestore-sender.js` は書く前の版を `base` として返す。
- 描き直しても入力中の欄が消えないよう、描き直す入力欄には必ず `id` を付ける（`deferWhileEditing`）。

- 参加用 URL を開いた人は、誰でも入力・編集できる（役割による権限の区別はしない）。その代わり、削除と修正には
  必ず確認を挟む。イベントそのものは削除できない。
- Firestore Web SDK のトランザクションの中ではクエリが使えない。読むドキュメントの ID は、メンバーの一覧と
  `gameCount` から組み立てる（research.md の R13a）。
- 2 ゲーム目以降の `scores` は、そのゲームを初めて開いたときに `ensureGameScores` で作る
  （data-model.md の「作る時期」）。
- 「1 つ戻す」で取り消すのは、その端末で入力した投球だけ。確認は挟まない。
- 削除できるゲームは、最後のゲームで、投球が無いときだけ。
- 幹事の操作（`src/data/admin-ops.js`）は、認証を待つ所から書き終わるまでを `connected()`（`withDeadline`）で包み、
  通信できなくても 10 秒で返す。入力の確かめは `connected()` の前に行う（002 の FR-106）。
- 幹事画面の操作は `run(fn, okMessage, { key, coalesce })` を通す。ボタンには `data-op` に同じ key を付ける。
  入力の欄から保存する操作は `coalesce: true`（送信中に変えた最後の値を、終わってから送る）。
- ゲームの準備（`ensureGameScores`）は `createGamePreparer` を通す。オフラインでは試みず、`online` でやり直す（002 の R109）。
- 識別（匿名認証）の状態は `src/data/auth-status.js` の `authStatus` が持つ。失敗の分け方は `src/data/auth-errors.js`
  （005 の R402）。設定の誤りではやり直さない。幹事の操作は `authReady` を直接待たず、`connected()` の中の
  `authStatus.waitForAuth(authReady)` を通す（設定の誤りなら `auth-config` ですぐ失敗する。005 の R405）。
- 幹事画面のボタンで保存するフォームの入力欄は `keepDraft()` で包み、監視の更新で描き直しても打った値を残す（002 の R110）。
- 上部のナビゲーションは「スコアを見る」「入力する」だけ。「幹事」「参加用 QR」は、`index.html` の `#footer` に `main.js` の `onRoute` が
  `pageFooter(route)` で作る（画面に固定しない。通知に隠れないよう下に大きめの余白。007 の R601・R609）。

## コマンド

```bash
npm install
npm run emulators    # Emulator（Firestore: 8280・WebSocket 9250、Auth: 9199）
npm run dev          # 開発サーバー（http://127.0.0.1:5173、Emulator につなぐ）
npm run test:unit    # スコア計算などのユニットテスト（Vitest）
npm run test:rules   # セキュリティルールのテスト（Firebase Emulator）
npm run test:e2e     # 画面のテスト（Playwright: iPhone SE、iPad 縦、iPad 横、幅 360px・768px）
npm run build        # 公開用のビルド。接続の設定が欠けている・VITE_USE_EMULATOR=1・demo- の ID・デプロイ先と食い違う・NODE_ENV=development、なら止まる
```

- デプロイ先の指定（`.firebaserc`）はリポジトリで管理しない（003 の R201）。使う人が `npx firebase use --add` で手元に作る。
  本番のプロジェクト ID や接続の設定の値を、リポジトリのファイルに書かない。
- `npx firebase deploy` は、`firebase.json` の `predeploy` で `npm run build` を動かす。確かめは `scripts/deploy-check.js`
  と `vite.config.js` の `deployCheck`（003 の R204・R205）。画面のテストのビルドは `--mode e2e` で、確かめの対象外（R206）。
- Emulator につなぐとき（開発サーバーと `VITE_USE_EMULATOR=1`）は、`src/firebase-config.js` が手元の `.env` の値を見ずに
  demo の値を使う（R203）。

- 完了と報告する前に、`test:unit` と `test:rules` を通す。画面に関わる変更では `test:e2e` も通す。
- **`firebase deploy` は外に公開する操作なので、必ず利用者に確かめてから実行する。**
- 確かめる手順の全体は `specs/001-bowling-score-sharing/quickstart.md` にある。
- 画面のテストは `firebase emulators:exec` の中で動かす。Playwright の `webServer` で Emulator を立てると、
  Java のプロセスが残ってポートがふさがることがあった。一部のファイルだけ動かすときは
  `npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test <名前> --project=iphone-se"`。
- テストで使う Firebase のプロジェクト ID は `demo-bowling`（Emulator 専用）。`.firebaserc` に頼らないよう、`emulators`・
  `test:rules`・`test:e2e` のスクリプトは `--project demo-bowling` を明示している。本番の値は `VITE_FIREBASE_*` で渡す
  （手元の `.env.production.local`）。
- 画面のテストのアプリは、開発用とは別のポート（開発サーバー 5174、本番ビルド 4174、ビルドの出力は `dist-e2e`）で
  `playwright.config.js` が起動し、demo の値を環境変数で渡す。環境のファイルに本番の値があっても、テストの準備と同じ
  `demo-bowling` につながる（002 の R111）。`npm run dev` を動かしたままでもテストできる。
