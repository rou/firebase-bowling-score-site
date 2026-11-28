---

description: "Task list for ボウリングスコア共有アプリ"
---

# Tasks: ボウリングスコア共有アプリ

**Input**: Design documents from `/specs/001-bowling-score-sharing/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: テストのタスクを含める。理由は次の 3 つ。
- 憲章 III: スコア計算はテストを先に書く
- 憲章 VII: セキュリティルールはエミュレータでテストする
- 利用者の指定: 画面は Playwright で 3 つの画面サイズを確かめる

テストのタスクは実装より先に置き、失敗することを確かめてから実装する。

**Organization**: タスクはユーザーストーリーごとにまとめ、ストーリーごとに実装とテストができるようにする。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 並行して進められる（別のファイルで、終わっていないタスクに依存しない）
- **[Story]**: どのユーザーストーリーのタスクか（US1〜US6）
- 説明には正確なファイルのパスを書く
- データの制約は `data-model.md` の `コレクション.フィールド` を参照する（制約の本文は data-model.md が正）

## Path Conventions

- 1 つの Web アプリで、リポジトリの直下に `index.html`・`src/`・`tests/`・`public/` を置く（plan.md の Project Structure）

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: プロジェクトの初期化と基本の構成

- [X] T001 `package.json` を作る。`"type": "module"` にし、scripts に `dev`・`build`・`preview`・`test:unit`・`test:rules`・`test:e2e` を定義する（quickstart.md の各コマンド）
- [X] T002 依存を入れる。実行時は `firebase` と `qrcode-generator`、開発時は `vite`・`vitest`・`@firebase/rules-unit-testing`・`firebase-tools`・`@playwright/test`。`qrcode-generator` は入れる前に、サイズ・ライセンス・依存の有無を確かめる（research.md の R9）。結果は `package.json` と `package-lock.json` に残る
- [X] T003 [P] `.gitignore` を作る（`node_modules/`、`dist/`、`test-results/`、`playwright-report/`、エミュレータのログ）
- [X] T004 [P] `vite.config.js` を作る。出力先は `dist/`。ビルドしたファイルの一覧を `dist/sw.js` に書き込むプラグインは、中身を空にした形だけ用意する（research.md の R4、中身は T062）
- [X] T005 [P] `vitest.config.js` を作る。プロジェクトは 2 つ。`unit` は `tests/unit/**/*.test.js` で環境は node、`rules` は `tests/rules/**/*.test.js`
- [X] T006 [P] `playwright.config.js` を作る。プロジェクトは `iphone-se`・`ipad-portrait`・`ipad-landscape` の 3 つ（research.md の R17）。`webServer` は 2 つ用意する。1 つは Emulator と Vite の開発サーバー、もう 1 つは本番用にビルドした `vite preview`（Service Worker を有効にして確かめる T055 用、research.md の R4）。デバイスの名前は `playwright.devices` にあることを確かめる
- [X] T007 [P] `firebase.json` と `.firebaserc` を作る。hosting は `dist`。firestore には `firestore.rules` と `firestore.indexes.json` を指定し、emulators は firestore・auth・hosting にする。`.firebaserc` のプロジェクト ID は仮の値にし、利用者に確かめる
- [X] T008 [P] `firestore.indexes.json` を作る（空のインデックス）
- [X] T009 [P] `index.html` を作る。`lang="ja"`、`viewport`、`<main id="app">`、`/src/main.js` の読み込みを入れる
- [X] T010 [P] Emulator の前提を確かめる。`java -version` が Firebase Emulator の求めるバージョンを満たすかを調べ、結果を `specs/001-bowling-score-sharing/quickstart.md` の「前提」に書く

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: どのユーザーストーリーにも必要な土台

**⚠️ CRITICAL**: この Phase が終わるまで、ユーザーストーリーの作業は始めない

### スコア計算（憲章 III: テストを先に書く）

- [X] T011 [P] `tests/unit/bowling.test.js` を書く。`contracts/score-module.md` の `nextRoll`・`analyze`・`frameMarks`・`isValidRolls`・`applyRoll` について、「必須のテストケース」の表をすべて含める。実行して、失敗することを確かめる
- [X] T012 `src/score/bowling.js` を実装する（`contracts/score-module.md`）。試作版 `prototype/bowling.html` の `next`・`analyze`・`marks` を基にし、T011 がすべて通るようにする（FR-017・FR-018）

### セキュリティルール（憲章 VII: テストと同時に）

- [X] T013 [P] `tests/rules/firestore.rules.test.js` を書く。`contracts/firestore-rules.md` の表の各行について、許可のテストと拒否のテストを書く。対象は `events`・`players`・`scores`・collection group で、期限後（`writableUntil` を過ぎた）の書き込みの拒否と、イベントの削除の拒否（FR-001a）も含める。実行して、失敗することを確かめる
- [X] T014 `firestore.rules` を実装する（`contracts/firestore-rules.md`）。検証するフィールドは次のとおりで、制約は data-model.md のとおり。T013 がすべて通るようにする
  - `data-model.md` の `events.name`・`events.date`・`events.gameCount`・`events.lanes`・`events.createdAt`・`events.writableUntil`
  - `players.name`・`players.family`・`players.lane`・`players.handicap`・`players.order`
  - `scores.playerId`・`scores.game`・`scores.rolls`・`scores.lane`・`scores.order`・`scores.handicap`・`scores.updatedAt`・`scores.updatedBy`

### アプリの土台

- [X] T015 [P] `src/firebase.js` を実装する。中身は次の 3 つ（research.md の R4・R5）
  - `initializeApp`
  - `initializeFirestore` に `persistentLocalCache` と `persistentMultipleTabManager` を指定する
  - `signInAnonymously` を呼び、認証が済むのを待つ Promise を返す（FR-035）

  開発中（`import.meta.env.DEV`）は Emulator につなぐ
- [X] T016 [P] `src/router.js` を実装する。research.md の R10 の URL を、画面のモジュールに割り当てる。`hashchange` で画面を切り替え、戻るボタンでも動くようにする
- [X] T017 `src/main.js` を実装する。`firebase.js` を初期化し、`router.js` を起動する。Service Worker は本番（`import.meta.env.PROD`）のときだけ登録する
- [X] T018 [P] `src/styles/base.css` を作る。中身は次のとおり（憲章 I、FR-034）
  - フォントは端末のもの（research.md の R8）
  - 本文は 16px 以上
  - ボタンと入力欄の最小の大きさは 44×44px
  - `:focus-visible` の枠を付ける
  - ページ全体は `overflow-x: clip`
- [X] T019 [P] `src/styles/theme.css` を作る。`light-dark()` でライトとダークの配色の変数を定義し、`prefers-color-scheme` に従う（FR-033）。本文のコントラスト比は、両テーマとも 4.5:1 以上にする（憲章 VIII）
- [X] T020 `src/data/event-store.js` を実装する。中身は次のとおり（FR-027、research.md の R15）
  - イベントのドキュメント、`players` コレクション、`scores` コレクションに `onSnapshot` を 1 回だけ張る
  - メモリ上の状態として持ち、変わったら購読者に知らせる
  - 画面を切り替えても、監視は張り直さない
  - 読んだ `scores.rolls`（`data-model.md` の `scores.rolls`）は `isValidRolls` で確かめ、不正なものは空として扱って警告を出す
  - `events.lanes` に無いレーンを指す `scores.lane`・`players.lane`（`data-model.md` の `scores.lane`・`players.lane`）は、null（割り当て無し）として扱う（research.md の R13a）
- [X] T021 [P] `src/ui/components/toast.js` を実装する。画面の下に通知を出し、閉じるまで残す。操作のボタンを 1 つ付けられるようにする
- [X] T022 [P] `tests/e2e/fixtures.js` を作る。画面のテストで使う、Emulator にデータを入れる関数を置く。イベント、メンバー、家族、レーン、指定した `rolls` を持つスコアを、`@firebase/rules-unit-testing` の `withSecurityRulesDisabled` で書き込む。テストごとに Emulator のデータを消す関数も置く

**Checkpoint**: 計算とルールのテストが通り、空の画面が開ける。ここからユーザーストーリーに進める

---

## Phase 3: User Story 1 - イベントを作って参加者に共有する (Priority: P1) 🎯 MVP

**Goal**: 幹事がイベント・メンバー・家族・レーン・ゲームごとの割り当てを作り、参加用の URL と QR コードを共有できる

**Independent Test**: 3 家族・10 人・3 ゲームのイベントを作り、2 レーンに割り当てる。参加画面の QR コードを別の端末で開き、同じイベントのメンバー一覧が出ることを確かめる

### Tests for User Story 1 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T023 [P] [US1] `tests/unit/event-helpers.test.js` を書く。確かめるのは次の 2 つ
  - `computeWritableUntil(date)`: `'2026-12-20'` → `2026-12-21T23:59:59+09:00`。月末と年末をまたぐ場合も含める（`data-model.md` の `events.writableUntil`）
  - `buildGameScores(players, previousScores, game)`: 最初のゲームはメンバーの初期値、2 ゲーム目からは直前のゲームの `lane`・`order`・`handicap` を引き継ぐ（`data-model.md` の `scores.lane`・`scores.order`・`scores.handicap`）
- [X] T024 [P] [US1] `tests/e2e/create-event.spec.js` を書く。イベントを作り、メンバー 10 人・3 家族・2 レーンを登録し、ゲーム 2 の割り当てとハンデを変える。そのあと参加画面に QR コードと URL が出て、別のブラウザコンテキストで URL を開くとメンバーが見えることを確かめる。ゲーム 2 のハンデを変えても、ゲーム 1 の値は変わらないことも確かめる。ゲーム 1 の割り当てを直してからゲーム 2 を初めて開くと、直した値が初期値になることも確かめる（spec のストーリー 1 の受け入れシナリオ 1〜6）

### Implementation for User Story 1

- [X] T025 [P] [US1] `src/data/event-helpers.js` を実装する。中身は `computeWritableUntil` と `buildGameScores` の純粋関数で、T023 が通るようにする
- [X] T026 [US1] `src/data/admin-ops.js` を実装する。どれも `runTransaction` を使う
  - `createEvent`: `data-model.md` の `events.name`・`events.date`・`events.gameCount` を受け取る。`events.lanes` は空、`events.createdAt` と `events.writableUntil` は `computeWritableUntil` で入れる。メンバーがまだいないので、`scores` は作らない
  - `updateEvent`: 名前と日付の変更。`writableUntil` は変えない
  - `addPlayer`・`updatePlayer`: `data-model.md` の `players.name`・`players.family`・`players.lane`・`players.handicap`・`players.order`。追加のときは、`scores` のドキュメントが既にあるゲームのぶんだけ作る（data-model.md の「作る時期」）
  - `deletePlayer`: そのメンバーの `scores` もまとめて消す
  - `renameFamily`: その家族のメンバー全員の `players.family` を 1 回で書き換える（FR-003）
  - `addLane`・`renameLane`・`deleteLane`: `data-model.md` の `events.lanes`。`deleteLane` は、そのレーンを指す `scores.lane` に投球のあるものがあれば断る。無ければ、そのレーンを指す `players.lane` と `scores.lane` を null にしてから消す（FR-004a）
  - `ensureGameScores(game)`: ゲーム 2 以降で、そのゲームの `scores` が無いメンバーのぶんを、直前のゲームの値から `buildGameScores` で作る（data-model.md の「作る時期」）
  - `setAssignment(game, playerId, { lane, order, handicap })`: `data-model.md` の `scores.lane`・`scores.order`・`scores.handicap`

  トランザクションの中ではクエリが使えない（Firestore Web SDK の `transaction.get` はドキュメントの参照だけを受け取る）。そのため、対象のドキュメントは、`event-store.js` が持つメンバーの一覧と `events.gameCount` から ID（`{playerId}_{game}`）を作って 1 つずつ読む。`ensureGameScores` は、トランザクションの中で既にあるドキュメントを確かめ、あるものは作らない（複数の端末が同時に開いても二重に作らない）。

  期限を過ぎて書けなかった場合は、分かりやすいエラーを返す
- [X] T027 [P] [US1] `src/ui/components/qr.js` を実装する。`qrcode-generator` で URL の QR コードを SVG として描く。テーマが変わっても読めるように、背景は白にする
- [X] T028 [P] [US1] `src/ui/views/top.js` を実装する。イベントを作るフォーム（名前・日付・ゲーム数）を置き、作ったら `#/e/{eventId}/admin` に移る（FR-001）
- [X] T029 [US1] `src/ui/views/admin.js` の、イベント・メンバー・家族・レーンの部分を実装する（contracts/ui-screens.md の幹事画面）
  - メンバーの家族は、既にある名前から選ぶか新しく入力する
  - メンバーの削除は確認を挟み、投球があるときは記録も消えると警告する（FR-009）
  - レーンの削除は確認を挟む。投球のあるメンバーが割り当てられているレーンは、削除のボタンを押せず、先に割り当てを変えるよう案内する（FR-004a）
- [X] T030 [US1] `src/ui/views/admin.js` に、ゲームごとの割り当ての部分を加える。ゲームを選び、メンバーごとにレーン・投球順・ハンデを決める。「このゲームは投げない」（`lane = null`）も選べる。ゲームを開いたときに `ensureGameScores(game)` を呼び、直前のゲームの値が初期値として入るようにする（FR-005、FR-002a）
- [X] T031 [US1] `src/ui/views/share.js` を実装する。閲覧用 URL の QR コード、URL の文字列、「URL をコピー」（`navigator.clipboard`。使えないときは文字列を選択状態にする）、入力画面へのリンクを置く（FR-008）

**Checkpoint**: イベントを作って QR コードで共有できる。T023・T024 が通る

---

## Phase 4: User Story 2 - レーンで投球をすばやく入力する (Priority: P1)

**Goal**: レーンの端末で、大きなボタンで投球を入力できる。押せないボタンは無効になり、フレームが終わったら自動で次の人に移る。「1 つ戻す」で、その端末の入力を取り消せる

**Independent Test**: 1 レーン 3 人の割り当てで 1 ゲーム分をボタンだけで入力し、各メンバーの合計点が手計算と一致することを確かめる

### Tests for User Story 2 ⚠️

- [X] T032 [P] [US2] `tests/unit/order.test.js` を書く。`contracts/score-module.md` の `nextPlayerInLane` について、次の 3 つを確かめる。最後の人の次は最初の人に戻る、10 フレームを終えた人は飛ばす、全員が終わったら null を返す
- [X] T033 [P] [US2] `tests/unit/outbox.test.js` を書く。トランザクションを偽物の関数に差し替え、research.md の R2 の表のとおりに動くことを確かめる
  - set: `before` が一致したら書く、一致しなくても書く
  - undo: `before` が一致したら書く、一致しなければ書かずに知らせる
  - 古い順に 1 件ずつ送る
  - 失敗したら残す
  - `localStorage` に保存して読み戻せる
- [X] T034 [P] [US2] `tests/unit/history.test.js` を書く。積む、取り出す、300 件を超えたら古いものを捨てる、送信待ちリストに残っている操作を取り消す、を確かめる（research.md の R3）
- [X] T035 [P] [US2] `tests/e2e/input-lane.spec.js` を書く。確かめるのは次のとおり（spec のストーリー 2 の受け入れシナリオ 1〜9）
  - 1 投目は 0〜9 と X を押せる
  - 7 本の後は 0〜2 と / だけを押せる
  - ストライクの後は次の人に移り、最後の人の後は最初の人の次のフレームに移る
  - 10 フレーム目の 3 投目は、ストライクかスペアのときだけ投げられる
  - 「1 つ戻す」で取り消せる
  - 行をタップすると、入力する人を切り替えられる
  - キーボードの数字・x・/・-・Backspace で入力できる
  - 合計点が期待値と一致する

### Implementation for User Story 2

- [X] T036 [P] [US2] `src/score/order.js` を実装する（`nextPlayerInLane`）。T032 が通るようにする
- [X] T037 [US2] `src/data/outbox.js` を実装する（FR-028、research.md の R1・R2）。T033 が通るようにする
  - 操作 `{ opId, kind, docId, before, after, createdAt }` を `localStorage` の `bowling:{eventId}:outbox` に保存する
  - 認証が済んでいて通信できるときは、古い順に `runTransaction` で送る。トランザクションの中ではイベントのドキュメントも読み、`game <= gameCount` を確かめる
  - 書き込むフィールドは `data-model.md` の `scores.rolls`・`scores.updatedAt`・`scores.updatedBy`
  - 書けたら、`bowling:{eventId}:lastWritten` を更新する
- [X] T038 [US2] `src/data/history.js` を実装する（`bowling:{eventId}:history`、最大 300 件）。T034 が通るようにする。undo が `before` と一致しなかったときは、toast で「ほかの端末で変更されたため戻せません」と出す（FR-015a）
- [X] T039 [US2] `src/data/event-store.js` に、送信待ちリストを重ねて表示する処理を加える。サーバーの `rolls` の上に、まだ送っていない操作の `after` を重ね、画面にはすぐ反映する
- [X] T040 [P] [US2] `src/ui/components/scoresheet.js` を実装する（FR-019、FR-020、research.md の R6）
  - 1 人 1 行の表にする。名前の列と合計の列は `position: sticky` で固定し、フレームの部分は表の中だけで横にスクロールする
  - 投球の記号は `frameMarks`、累計点は `analyze` の `cumulative` を使う。どちらも 16px 以上で表示する
  - 入力中のフレームを強調する
  - スタイルは `src/styles/layout.css` に書く
- [X] T041 [P] [US2] `src/ui/components/keypad.js` を実装する（FR-011〜013、contracts/ui-screens.md）
  - ボタンは 0〜9、X と / をまとめた 1 つのボタン、「1 つ戻す」
  - `nextRoll` の `maxPins` から、押せないボタンを `disabled` にする。X は 10 本、/ は残りのピン数として記録する（FR-013）
  - 幅 600px 以下は 4 列、それより広いと 6 列
  - ボタンの高さは 52px 以上
- [X] T042 [US2] `src/ui/views/input.js` を実装する（FR-010、FR-014〜016b、FR-020a）
  - **レーンの選択**: `bowling:{eventId}:lane` に覚える
  - **ゲームの準備**: 開いたゲームの `scores` が無ければ、`ensureGameScores(game)` で作る
  - **確認**: 「1 つ戻す」には確認を挟まない（FR-015）
  - **見出し**: 入力中のメンバー・フレーム・何投目か・残りのピン数
  - **画面の構成**: そのレーンのスコア表と入力パッドを並べる
  - **入力の流れ**: `applyRoll` → outbox に set 操作を足す → history に積む → フレームが終わったら `nextPlayerInLane` で次の人に移る
  - **切り替えとスクロール**: 行をタップすると入力する人を切り替える。入力中のフレームへは `scrollIntoView` で動かす
  - **キーボード**: 数字・x・/・-・Backspace で入力できる
  - **終了**: 全員が終わったら「このゲームは終了」と出して、ボタンを押せなくする
- [X] T043 [US2] `src/styles/layout.css` に、入力画面のレイアウトを足す。入力パッドは画面の下に固定し、`env(safe-area-inset-bottom)` の分を空ける

**Checkpoint**: 入力画面で 1 ゲームを入力でき、点数が正しい。T032〜T035 が通る

---

## Phase 5: User Story 3 - スマホでスコア表を見る (Priority: P1)

**Goal**: 参加用 URL から、ログインせずに全員のスコア表を見られる。名前と合計が見えたまま、10 フレームを読める。ほかの端末の入力が自動で反映される

**Independent Test**: 幅 360px でイベントを開き、ページ全体が横にずれないこと、名前と合計が見えたまま表の横スクロールで 10 フレームを読めることを確かめる

### Tests for User Story 3 ⚠️

- [X] T044 [P] [US3] `tests/e2e/viewer-layout.spec.js` を書く。3 つのプロジェクトに加えて、幅 360px と幅 768px に固定した画面で、次を確かめる（FR-020、SC-008、憲章の品質ゲート）
  - `document.documentElement.scrollWidth` が画面の幅を超えない
  - 名前の列と合計の列が、表を横にスクロールしても見えている
  - 768px 以上では、表がスクロールしない
  - ライトとダークの両方のテーマで表示を確かめ、スクリーンショットを撮る
- [X] T045 [P] [US3] `tests/e2e/realtime.spec.js` を書く。2 つのブラウザコンテキストで、片方（入力画面）の入力が、もう片方（閲覧画面）に 5 秒以内に反映されることを確かめる（SC-005）。閲覧画面に、投球を記録するボタンが無いことも確かめる（FR-009a）

### Implementation for User Story 3

- [X] T046 [US3] `src/ui/views/viewer.js` を実装する（contracts/ui-screens.md の閲覧画面）
  - ゲームを切り替えるボタンを置く
  - スコア表はレーンごとに分け、`scoresheet.js` を使う。`data-model.md` の `scores.lane` が null のメンバーは出さない
  - 入力画面・幹事画面・参加画面へのリンクを置く
  - `scores` のドキュメントがまだ無いゲームは「まだ始まっていません」と表示する
  - 投球を記録する操作は置かない（FR-009a）
- [X] T047 [US3] `src/ui/views/viewer.js` に、絞り込み（全員・家族ごと・メンバーごと）を足す（FR-021）。選んだ絞り込みは URL のクエリ（`?family=`・`?player=`）に残し、共有や再読み込みでも保たれるようにする
- [X] T048 [US3] `src/styles/layout.css` に、閲覧画面のレイアウトを足す。1024px 以上は 2 列（左にスコア表、右にランキングの場所）、それより狭いと 1 列にする（research.md の R7）

**Checkpoint**: ストーリー 1〜3 で、作る・入力する・見るがそろう（MVP）

---

## Phase 6: User Story 4 - 個人・家族のランキングを見る (Priority: P2)

**Goal**: ゲームごとの個人ランキング、ゲームごとの家族別ランキング、通算の家族別ランキングを、ハンデ込みで見られる

**Independent Test**: 2 家族・4 人のスコアを入れ、各ランキングの順位と点が手計算と一致すること、別の端末の入力が数秒以内に反映されることを確かめる

### Tests for User Story 4 ⚠️

- [X] T049 [P] [US4] `tests/unit/ranking.test.js` を書く。`contracts/score-module.md` の `rankPlayers`・`rankFamilies`・`rankFamiliesOverall` について、次の場合を含める
  - 同点（1, 1, 3 の順位になる）
  - `data-model.md` の `scores.lane` が null のメンバー（除外する）
  - 途中のメンバー
  - `rolls` が空のメンバー
  - 1 家族だけのイベント
  - ゲームごとにハンデが違う場合（`data-model.md` の `scores.handicap`）
  - 小数第 1 位への丸め
  - 通算は、1 人 1 ゲームあたりの平均で計算する
- [X] T050 [P] [US4] `tests/e2e/ranking.spec.js` を書く。2 家族・4 人の入力の後、ゲームごとの個人と家族別、通算の家族別の順位と点が期待値と一致すること、「途中」の表示が出ることを確かめる。`ipad-landscape` では、ランキングが右の列に出ることも確かめる

### Implementation for User Story 4

- [X] T051 [US4] `src/score/ranking.js` を実装する。T049 が通るようにする
- [X] T052 [P] [US4] `src/ui/components/ranking-view.js` を実装する（FR-022〜026）
  - 切り替えるのは「個人」「家族別」「家族別（通算）」の 3 つ
  - 個人には、ハンデなしの点・ハンデ・ハンデ込みの点を出す
  - 順位の 1 位を色と記号の両方で示す（憲章 VIII）
  - 投げ終わっていない人には「途中」と出す
- [X] T053 [US4] `src/ui/views/viewer.js` と `src/ui/views/input.js` に、`ranking-view.js` を組み込む。入力画面の 1024px 以上では、左にスコア表と入力パッド、右にランキングを並べる（research.md の R7）。スタイルは `src/styles/layout.css` に書く

**Checkpoint**: ランキングが正しく出て、自動で更新される

---

## Phase 7: User Story 5 - 電波が切れても入力を続ける (Priority: P2)

**Goal**: オフラインでも入力でき、再読み込みしても消えず、通信が戻ったら自動で同期する。状態が画面で分かる。ほかの端末に上書きされたら知らせ、元に戻せる

**Independent Test**: 入力画面をオフラインにして 3 投入力し、再読み込みしてから通信を戻す。入力が残り、ほかの端末に自動で反映されることを確かめる

### Tests for User Story 5 ⚠️

- [X] T054 [P] [US5] `tests/unit/conflicts.test.js` を書く。上書きの通知を出すかどうかの判定（research.md の R2）を確かめる
  - `updatedBy` が自分の uid なら出さない
  - 自分が最後に書いた rolls が、届いた rolls の先頭部分なら出さない
  - それ以外は出す
  - `hasPendingWrites` が true のときは判定しない
- [X] T055 [P] [US5] `tests/e2e/offline-sync.spec.js` を書く（spec のストーリー 5 の受け入れシナリオ 1〜4、SC-006）
  - `context.setOffline(true)` で 3 投を入力する
  - 「オフライン」「送信待ち 3 件」が出る
  - 再読み込みしても入力が残る（本番のビルドを `vite preview` で開き、Service Worker を有効にする）
  - `setOffline(false)` にすると送信待ちが 0 件になり、別のコンテキストの閲覧画面に反映される
- [X] T056 [P] [US5] `tests/e2e/conflict.spec.js` を書く。2 つのコンテキストで、同じメンバー・ゲームに違う rolls を書く。上書きされた側に「ほかの端末の入力で置き換わりました」が出て、「元に戻す」で元の rolls に戻ることを確かめる（FR-031）

### Implementation for User Story 5

- [X] T057 [US5] `src/data/conflicts.js` を実装する（research.md の R2）。`event-store.js` の更新から判定し、通知が必要なら toast に「元に戻す」（`lastWritten` の rolls を `after` にする set 操作）を付けて出す。T054 が通るようにする
- [X] T058 [P] [US5] `src/ui/components/status-bar.js` を実装する。「オフライン」「送信待ち N 件」「同期済み」「編集期間は終わりました」を、文字と記号で画面の上に出す（FR-030、FR-036）。オンラインかどうかは `navigator.onLine` と `online`・`offline` のイベント、および `onSnapshot` の `metadata.fromCache` で判断する
- [X] T059 [US5] `src/data/outbox.js` に、自動で送る仕組みを足す（FR-029）。`online` イベント、認証の完了、アプリの起動のときに送り始める。失敗したら間隔を伸ばしながらやり直す。期限（`data-model.md` の `events.writableUntil`）を過ぎた、またはゲームが削除された（`data-model.md` の `scores.game` が `events.gameCount` を超える）ために拒否された操作は、送信待ちリストから「記録できなかった投球」（`localStorage` の `bowling:{eventId}:failed`）に移す。toast で件数を知らせ、タップするとメンバー・ゲーム・ピン数の一覧を出す（spec のエッジケース）
- [X] T060 [US5] `src/main.js` と各画面に、`status-bar.js` と `conflicts.js` を組み込む。閲覧画面でもオフラインのときは「オフライン」を出し、最後に受け取ったスコアを表示したままにする（spec のエッジケース）
- [X] T061 [US5] `public/sw.js` を実装する。ビルドしたファイルを install のときにキャッシュし、`fetch` ではキャッシュを先に返す。古いキャッシュは activate のときに消す。Firestore と認証の通信はキャッシュしない（research.md の R4）
- [X] T062 [US5] `vite.config.js` のプラグイン（T004）を実装する。`generateBundle` でビルドしたファイルの一覧とバージョンの文字列を `sw.js` に書き込む

**Checkpoint**: オフラインでの入力、再読み込み、自動の同期、上書きの通知と復元が動く

---

## Phase 8: User Story 6 - ゲームを追加し、間違いを直す (Priority: P3)

**Goal**: ゲームを追加・削除（最後の空のゲームだけ）できる。どのフレームの投球でも後から直せる。当日のレーンの変更でも、入力済みの投球が消えない

**Independent Test**: 4 ゲーム目を追加して入力できること、ゲーム 1 の 5 フレーム目を直すと累計点とランキングが計算し直されることを確かめる

### Tests for User Story 6 ⚠️

- [X] T063 [P] [US6] `tests/unit/edit-rolls.test.js` を書く。`replaceFrame(rolls, frameIndex, newFrameRolls)` について、次を確かめる
  - 9 本をストライクに直したとき、後ろのフレームの投球がずれずに残る（spec のストーリー 6 の受け入れシナリオ 3）
  - ストライクを 9-0 に直したときも同じ
  - 10 フレーム目を直せる
  - 直した結果が `isValidRolls` を満たさないときは例外を投げる
- [X] T064 [P] [US6] `tests/e2e/edit-game.spec.js` を書く。確かめるのは次のとおり（spec のストーリー 6 の受け入れシナリオ 1〜4、FR-006a）
  - ゲームを追加すると、直前のゲームの割り当てとハンデが引き継がれる
  - 5 フレーム目を直して保存すると、確認が出て、点数とランキングが計算し直される
  - レーンを 3 本から 2 本に減らしても、投球が消えない。投球のあるメンバーが割り当てられているレーンは削除のボタンを押せず、割り当てを変えてからなら削除できる（FR-004a）
  - 最後のゲームに投球があると「最後のゲームを削除」が押せず、理由が出る。投球が無ければ削除できる

### Implementation for User Story 6

- [X] T065 [P] [US6] `src/score/edit.js` に `replaceFrame` を実装する。フレームごとに投球を分けて差し替え、組み立て直す。T063 が通るようにする
- [X] T066 [US6] `src/data/admin-ops.js` に、`addGame` と `deleteLastGame` を足す（research.md の R14）
  - `addGame`: `data-model.md` の `events.gameCount` を 1 増やす。新しいゲームの `scores` は、そのゲームを初めて開いたときに `ensureGameScores` が作る
  - `deleteLastGame`: 1 回のトランザクションで、イベントと、メンバー全員ぶんの最後のゲームの `scores`（ID は `{playerId}_{game}`）を読む。`data-model.md` の `scores.rolls` がすべて空のときだけ、`events.gameCount` を 1 減らし、その `scores` を消す。空でなければ理由を付けて断る
- [X] T067 [US6] `src/ui/views/admin.js` に、「ゲームを追加」と「最後のゲームを削除」を足す。削除は確認を挟む。投球があるときはボタンを押せず、理由を出す（FR-006・FR-006a）
- [X] T068 [US6] `src/ui/views/admin.js` に、投球の修正を足す（FR-007、FR-009）
  - メンバーとゲームを選び、`scoresheet.js` のフレームをタップすると、`keypad.js` でそのフレームを打ち直せる
  - 打ち直した結果は `replaceFrame` で組み立てる
  - 保存の前に確認を出し、outbox に set 操作として足す

**Checkpoint**: すべてのユーザーストーリーが動く

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: ストーリーをまたぐ仕上げと品質ゲート（憲章の「開発ワークフローと品質ゲート」）

- [X] T069 [P] `tests/e2e/a11y-theme.spec.js` を書く。3 つのプロジェクトと、幅 360px・幅 768px に固定した画面で、次の 3 つを確かめる（憲章 I・VIII、FR-034）
  - 全画面のボタンの大きさが 44×44px 以上
  - 本文の文字が 16px 以上
  - ライトとダークの両方で、主な文字のコントラスト比が 4.5:1 以上
- [X] T070 [P] 画面の文言がすべて日本語であることを確かめる（FR-032）。英語のまま残っているラベルや `aria-label` を `src/ui/` から探して直す
- [ ] T071 読み取り・書き込みの回数を確かめる。Emulator で 10 人・3 ゲームを入力し、Emulator UI の Requests で回数を数える。research.md の R15 の見込みと比べ、結果を `specs/001-bowling-score-sharing/research.md` の R15 に書き足す（憲章 VI）。数値は Firebase 公式の料金ページの無料枠と照らし合わせる
  - **状況（2026-11-28）**: 未実施。Emulator UI の Requests で数える手順は手作業で、まだ行っていない。見込みは research.md の R15（読み取り約 35,000 回・書き込み約 700 回）のまま。本番では Firebase コンソールの「使用量」で確かめる。
- [ ] T072 `specs/001-bowling-score-sharing/quickstart.md` の手順を、上から順にすべて実行する。結果（通ったもの・失敗したもの）を記録する。本物の iPhone と iPad での確認（機内モードでの入力と同期、ライトとダークの両方での表示）も行う。SC-001（イベント作成から QR 表示まで 5 分以内）、SC-002（レーンの割り当て直しが 1 分以内）、SC-004（QR を読み取ってから 30 秒以内にスコア表が見える）は、手で時間を計って記録する
  - **状況（2026-11-28）**: 自動の部分（ユニット 118 件、ルール 63 件、画面 73 件、ライトとダークの両方）はすべて通った。本物の iPhone と iPad での確認と、SC-001・SC-002・SC-004 の時間の計測は未実施（手作業が必要）。
- [ ] T073 デプロイの準備をする。Firebase プロジェクトの ID を `.firebaserc` に入れ、匿名認証と Firestore を有効にする手順を `specs/001-bowling-score-sharing/quickstart.md` に書く。`npx firebase deploy` は、利用者の確認を得てから実行する
  - **状況（2026-11-28、003 で方針を変更）**: OSS として、だれでも自分のプロジェクトで動かす形にした（specs/003-own-firebase-project/）。`.firebaserc` はリポジトリで管理せず、`npx firebase use --add` で手元に作る。接続の設定は手元の `.env.production.local` に書く。手順は README の「自分の Firebase プロジェクトで動かす」。残りは、作者自身のプロジェクトの作成、匿名認証と Firestore の有効化、`firebase deploy`（利用者の作業・確認が必要）。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 依存なし。すぐ始められる
- **Foundational (Phase 2)**: Setup の後。すべてのユーザーストーリーの前提になる
- **User Stories (Phase 3〜8)**: どれも Foundational の後
- **Polish (Phase 9)**: 必要なユーザーストーリーがすべて終わった後

### User Story Dependencies

- **US1 (P1)**: Foundational の後に始められる。ほかのストーリーには依存しない
- **US2 (P1)**: Foundational の後。動かして確かめるには、US1 で作ったイベントが必要。テストでは、`tests/e2e/fixtures.js`（T022）で Emulator にデータを直接入れて独立に確かめられる
- **US3 (P1)**: US2 の `scoresheet.js`（T040）を使う。T040 が終われば始められる
- **US4 (P2)**: `ranking.js` は Foundational の後なら単独で作れる。画面への組み込み（T053）は、US3 の T046 と US2 の T042 の後
- **US5 (P2)**: US2 の `outbox.js`（T037）を広げる。T037 の後
- **US6 (P3)**: US1 の `admin-ops.js`（T026）と `admin.js`（T029・T030）の後。投球の修正（T068）は、US2 の `keypad.js`・`outbox.js` も使う

### Within Each User Story

- テストを先に書き、失敗することを確かめてから実装する
- 純粋関数（`src/score/`、`event-helpers.js`）→ データ（`src/data/`）→ 部品（`src/ui/components/`）→ 画面（`src/ui/views/`）の順に進める
- ストーリーを終えてから、次の優先度に進む

### Parallel Opportunities

- **Setup**: T003〜T010 は並行して進められる
- **Foundational**: T011 と T013 と T015・T016・T018・T019・T021・T022 は並行して進められる
- **ストーリーの中**: [P] の付いたテストは並行して書ける。純粋関数と部品も並行して作れる
- **ストーリーの間**: US4 の T049・T051（ランキングの計算）と US6 の T063・T065（フレームの差し替え）は、Foundational の後ならいつでも並行して進められる

---

## Parallel Example: User Story 2

```bash
# User Story 2 のテストを一緒に書く:
Task: "tests/unit/order.test.js の nextPlayerInLane のテスト"
Task: "tests/unit/outbox.test.js の送信待ちリストのテスト"
Task: "tests/unit/history.test.js の「1 つ戻す」の履歴のテスト"
Task: "tests/e2e/input-lane.spec.js の入力画面のテスト"

# テストの後で、別のファイルの部品を一緒に作る:
Task: "src/score/order.js の nextPlayerInLane"
Task: "src/ui/components/scoresheet.js のスコア表"
Task: "src/ui/components/keypad.js の入力パッド"
```

## Parallel Example: User Story 1

```bash
Task: "tests/unit/event-helpers.test.js の computeWritableUntil と buildGameScores のテスト"
Task: "tests/e2e/create-event.spec.js のイベント作成のテスト"
# テストの後:
Task: "src/data/event-helpers.js"
Task: "src/ui/components/qr.js"
Task: "src/ui/views/top.js"
```

---

## Implementation Strategy

### MVP First（US1 + US2 + US3）

このアプリは「作る・入力する・見る」の 3 つがそろって初めて使えるので、P1 の 3 つのストーリーを MVP とする。

1. Phase 1（Setup）と Phase 2（Foundational）を終える
2. Phase 3（US1）: イベントを作って共有できる → 確かめる
3. Phase 4（US2）: 入力できる → 確かめる
4. Phase 5（US3）: 見られる → **ここで止めて、MVP として確かめる**（本番に出すのは、オフラインに強くするという憲章 IV のために US5 の後にする）

### Incremental Delivery

1. MVP（US1〜US3）
2. US4（ランキング）→ 確かめる
3. US5（オフライン）→ 確かめる → **本番に出せる最小の形**（憲章 IV の品質ゲートを満たす）
4. US6（ゲームの追加と修正）→ 確かめる
5. Phase 9 の品質ゲートをすべて通してから、確認の上でデプロイする

---

## Notes

- [P] のタスクは、別のファイルで、依存が無いもの
- [Story] のラベルで、タスクとユーザーストーリーの対応を追える
- テストは実装より先に書き、失敗することを確かめる（憲章 III）
- タスクか、まとまった単位ごとにコミットする（git リポジトリはまだ無いので、始める前に `git init` が必要）
- 各 Checkpoint で止めて、ストーリーを単独で確かめる
- `prototype/bowling.html` は参考として残し、変更しない
