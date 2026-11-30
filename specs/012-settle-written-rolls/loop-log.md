# spec-loop の記録

## 2026-11-30 準備

- Issue: #21「すばやく続けて入力すると、まれに投球を取りこぼす（画面のテストが不安定）」
- ブランチ: `012-settle-written-rolls`（`main` の 4d0ba70 から）
- FEATURE_DIR: `specs/012-settle-written-rolls`
- specify 開始
- 参考: Issue のコメント（調査の結果）。送信の成功からサーバーの値が届くまでの 6〜10ms、表示が 1 投ぶん前に戻ることを確かめた
- Status: #21 Backlog → In progress

## 2026-11-30 specify

- spec.md を作った（User Story 3 つ、FR-1101〜FR-1113、SC-1101〜SC-1105）。[NEEDS CLARIFICATION] は 0 件
- checklists/requirements.md: 16/16 満たす（テストと部品の名前が出る理由を Notes に書いた）
- 既定の値: つなぎの表示の上限の時間を 10 秒（Assumptions）
- `.specify/feature.json` は `specs/012-settle-written-rolls` を指す
- specify 終わり

## 2026-11-30 clarify（1 周目）

- 質問 1 件: 送り終えた投球のサーバーの値が届かないとき → 利用者の答え: 30 秒でやめる（推奨は 10 秒だった）
- 自分で直した所: FR-1103 の「途中までの値」を「この端末がつなぎの表示の間に前に書いた値」にした（「1 つ戻す」のあとに古い値が遅れて届いても戻らないように）。User Story 2 のシナリオ 2・3、FR-1112、Assumptions も合わせた
- 残り: High 0・Medium 0・Low 0（すべて Clear）
- requirements.md: 16/16 → 16/16（Notes の時間の行を直した）
- 抜ける

## 2026-11-30 plan

- plan.md、research.md（R1101〜R1109）、data-model.md、contracts/outbox-settle.md、quickstart.md を作った
- 憲章のチェック: すべて合格（違反なし）
- 決めたこと: 表示の値（`displayFor`）と「送信待ち」（`pendingFor`、変えない）を分ける。書けたら op を外す前につなぎの表示を置く。終える条件は `observe` で、同じ値・どれとも違う値・30 秒。画面のテストは、書けた瞬間の通知の中でキーを送る `rapid-input.spec.js`

## 2026-11-30 checklist

- 作ったファイル: `checklists/review.md`（28 項目。テーマ: requirements の品質、PR のレビュー向け。送信待ちリストのつなぎの表示と、上書きの通知・「1 つ戻す」・オフラインとの関わり）
- 追加の質問: 無し（テーマ・深さ・読む人は入力で決まっていた）
- 直した所（spec.md）:
  - FR-1101: 続けて書けたら、つなぎの表示の値を置き換え、前の値を「前に書いた値」として覚える、を足した（CHK004）
  - FR-1103: 「届いた」はサーバーで確定した値の更新に限る（キャッシュと書きかけは数えない）を足した（CHK008）。30 秒は「最後に置いた（置き換えた）送信の成功から」にした（CHK007）
  - Edge Cases: 拒否と「1 つ戻す」が書けなかったときは、その値で置かず、前からのつなぎの表示はそのまま（CHK003）。30 秒たっても届かないときは一時的に前の状態に見えることを受け入れる（CHK024）。入力画面以外（幹事の修正、「元に戻す」）にも同じ決まりが当てはまる（CHK023）
- 判定し直し: 直した所が根拠に入る CHK002・CHK006・CHK007・CHK008・CHK009・CHK014・CHK024・CHK025 を、直したあとの内容で判定し直した（すべて満たす）
- 判定（すべて [x] にする）:
  - CHK001 — 満たす — FR-1101（書けた値を置く）、FR-1104（置かない場合）
  - CHK002 — 満たす — FR-1103（同じ値・違う値・30 秒）
  - CHK003 — 直して満たした — Edge Cases の拒否・「1 つ戻す」が書けなかったとき、plan R1104
  - CHK004 — 直して満たした — FR-1101 の置き換え、data-model.md の移り変わり
  - CHK005 — 満たす — Edge Cases の閲覧だけの端末、Key Entities（人とゲームごと）
  - CHK006 — 満たす — Assumptions（同じ人のゲームに書けた値の並び）、FR-1103（書いた値と同じ値）、plan R1105
  - CHK007 — 直して満たした — FR-1103（最後に置いた送信の成功から）、plan R1106（置き換えるたびにかけ直す）
  - CHK008 — 直して満たした — FR-1103（サーバーで確定した値の更新に限る）、plan R1105
  - CHK009 — 満たす — FR-1101 の例外が FR-1103・User Story 2 と同じ言葉
  - CHK010 — 満たす — FR-1105、data-model.md の表、contracts の displayFor
  - CHK011 — 満たす — FR-1106、plan R1102、contracts の pending()
  - CHK012 — 満たす — FR-1107 が 001 の R2 の条件と同じ
  - CHK013 — 満たす — FR-1109、contracts（serverRolls と observe で外から渡す）
  - CHK014 — 満たす — Clarifications・Edge Cases・FR-1103・FR-1112・Key Entities・Assumptions・plan がすべて 30 秒
  - CHK015 — 満たす — SC-1101〜SC-1103
  - CHK016 — 満たす — FR-1112・FR-1113（直す前に失敗を確かめる）
  - CHK017 — 満たす — SC-1102、quickstart.md の 3（3 端末 × 24 回）
  - CHK018 — 満たす — SC-1105（482 秒と件数）、plan R1108（loop-log.md と PR）
  - CHK019 — 満たす — User Story 2 のシナリオ 2
  - CHK020 — 満たす — User Story 2 のシナリオ 3
  - CHK021 — 満たす — Edge Cases のオフライン、FR-1110
  - CHK022 — 満たす — Edge Cases の再読み込み、FR-1108
  - CHK023 — 直して満たした — Edge Cases の入力画面以外から書いたとき（admin-correction.js も recordRolls を通る）
  - CHK024 — 直して満たした — Edge Cases のサーバーの値がなかなか届かない、Clarifications
  - CHK025 — 満たす — FR-1104、Edge Cases の送信の成功より先に届いた
  - CHK026 — 満たす — 背景（Issue #21 のコメント）、Assumptions、research.md の冒頭
  - CHK027 — 満たす — FR-1110、Assumptions（依存を足さない）、plan の憲章のチェック
  - CHK028 — 満たす — FR-1111
- 承認: review.md 28/28（利用者に聞いた項目は無し）

## 2026-11-30 tasks

- tasks.md を作った（T001〜T017。US1: T002〜T008、US2: T009〜T011、US3: T012〜T013、仕上げ: T014〜T017）
- T017（手での確かめ）は利用者が行う

## 2026-11-30 analyze（1 周目）

- 件数: CRITICAL 0・HIGH 0・MEDIUM 1・LOW 3。カバー率 100%（FR 13・SC 5、タスク 17）。チェックリストの未チェック 0
- 直した所: I1（MEDIUM）SC-1102 と User Story 3 の「全体と同じ条件」を「`test:e2e` と同じ設定（Emulator、workers 1、3 端末）で各テスト 72 回以上」にし、quickstart.md の 3 とそろえた
- 判定し直し: CHK017 — 満たす（印は変えない）— SC-1102 と quickstart.md の 3 が同じ条件になった。CHK015 — 満たす（印は変えない）— SC-1102 の数（72 回、失敗 0）は変わらない
- 残した LOW: U1（FR-1107 は既存の conflicts のテストと T002(a) に頼る）、U2（幹事の修正の画面は同じ送信待ちリストを通るので専用のタスクなし）、U3（FR-1109 はユニットテストが node で動くことで足りる）
- 抜ける（件数の基準を満たした）

## 2026-11-30 終わり

- 完了: clarify 1 周（H0/M0）、analyze 1 周（C0/H0/M1→直した、L3 残り）、review.md 28/28
- 次: /impl-loop

## 2026-11-30 impl-loop: implement

- T004（直す前に落ちることの確かめ）:
  - ユニット: つなぎの表示の 6 件がすべて落ちた（`displayFor`・`observe` が無い）
  - 画面（`rapid-input`、iphone-se）: 3 件とも落ちた。「7 → 2」は見出しが「山田 健」のまま（`[2]` だけが残った）、「5 → /」は「10 フレーム 2 投目・残り 5 本」のまま、続けて 8 投の間に表示が前の状態に戻った記録が残った
- T005〜T008: `outbox.js` につなぎの表示（`settling`・`displayFor`・`observe`・`serverRolls`）、`event-store.js` の `setOverlay(rollsFn, pendingFn)`、`session.js` のつなぎ。ユニット 232 件、`rapid-input` 3 端末 9 件が通った
- T009・T010: 終え方のテスト 6 件を足した。3 件（違う値で終える・30 秒・時計の差し替え）は T005 のあとのコードで落ちた。残りの 3 件（前に書いた値・「1 つ戻す」・拒否）は、T005 のあとのコードが違う値をすべて無視するので先に通っていた（「違う値で終える」を足したときに、終えすぎないことを確かめる役）。`earlier`・30 秒のタイマー・違う値で終えるを足し、27 件が通った
- T011: ユニット 238 件、画面の `conflict`・`offline-sync`・`input-lane`・`edit-game`・`connection-wait`・`rapid-input` 60 件が通った（4.3 分）
- T012（1 回目）: 1080 件中 2 件が失敗。どちらも 012 で直した巻き戻りとは別の形:
  - `mark-icons` の色のテスト（ipad-landscape、dark）: ボタンの見た目がすべて空。`buttonLook` が別々の呼び出しで読むので、描き直しで外された古いボタンを読んだ。テストを、1 回の呼び出しで 2 つのボタンを同時に読む形に直した（待ちは足していない）
  - `input-lane`（iphone-se、実行の最初の 1 回）: 「5」のあとの「/」が効かなかった。trace は全体の実行で上書きされて消えた。trace を残して 3 端末 × 40 回をやり直した（1 回目は Mac が落ちて 330 回で止まった。330 回は全部通過。2 回目は 360 回すべて通過）。再現しないので、原因は分からないまま記録する（直したあとの合計 906 回中 1 回）
- T012（2 回目、`mark-icons` を直したあと）: 3 端末 × `--repeat-each=24` で 1080 件すべて通過（15.9 分）。`playwright.config.js` に `retries` は無い
- T013: 全体の `test:e2e` は 251 件通過・失敗 0・2 件スキップ、470 秒（直す前は 482 秒、241 件通過・1 件失敗・2 件スキップ。件数は、直す前の 242 件（241 件通過と 1 件失敗）に `rapid-input` の 9 件を足した数）
- T014・T015: 001 の research.md の R1 に「つなぎの表示」の段落、CLAUDE.md に 012 の状態と送信待ちリストの決まり（`displayFor`・`pendingFor`・`observe`）を足した
- 手での確認の残り: T017（quickstart.md の 5。利用者が行う）
- T016: `test:unit` 238 件、`test:rules` 63 件、`mark-icons` を直したあとの全体の `test:e2e` 251 件通過・失敗 0・2 件スキップ（479 秒）

## 2026-11-30 impl-loop: converge（1 周目）

- 指摘 0 件（CRITICAL 0・HIGH 0・MEDIUM 0）。tasks.md は変えない。抜ける
- 手での確認の残り: T017（quickstart.md の 5）

## 2026-11-30 impl-loop: PR #22 のレビュー 1 往復目

- 指摘 3 件（すべて対応。どれも、つなぎの表示を値だけで照らす弱さ）:
  - data-model.md:24（Major）: 手元が [7] のまま [7,2] と「1 つ戻す」の [7] が書けると、戻しの成功で終え、遅れて届く [7,2] が出る → `serverRolls` をやめ、「送信中にその書き込みが届いたか」（`echoSeen`）で決める（R1104）
  - outbox.js:122（Minor）: 送信中にこの書き込みとほかの端末の値が続けて届くと、成功のときに古い値を置く → 同じ直し（届いていたら置かない）
  - outbox.js:168（Major）: ほかの端末が前の値に戻すと、遅れて届いた自分の値として無視する → `observe(docId, rolls, { mine })`、`session.js` が `updatedBy` と自分の uid で決める。ほかの端末の更新は終える
  - 本文の Architecture findings（Trivial）: 値の比べでは書き込みの元を見分けられない → 上の `mine` で、ほかの端末が前の値に戻した場合は見分けられるようにした
- 直した所: `src/data/outbox.js`・`src/data/session.js`、`tests/unit/outbox.test.js`（4 件足し、1 件を置き換え。前のコードで 3 件が落ちた）、spec.md（FR-1103・FR-1104・Edge Cases・Assumptions）、plan.md、research.md（R1104・R1105）、data-model.md、contracts、tasks.md（T018）
- 判定し直し（印は変えない）: CHK001 — 満たす — FR-1101・FR-1104（送信中に届いたら置かない）。CHK002 — 満たす — FR-1103（ほかの端末の書き込みを足した）。CHK006 — 満たす — Assumptions（書いた人で見分ける）。CHK008 — 満たす — FR-1103。CHK013 — 満たす — contracts（`observe` の `mine` で外から渡す）。CHK020 — 満たす — User Story 2 のシナリオ 3 と FR-1103。CHK025 — 満たす — FR-1104・Edge Cases
- テスト: test:unit 242 件、test:rules 63 件、test:e2e 251 件通過・2 件スキップ（476 秒）

## 2026-11-30 impl-loop: PR #22 のレビュー 2 往復目

- 指摘 1 件（対応）: outbox.js:180（Major）— [7]・[7,2]・「1 つ戻す」の [7] が書けたあと、最初の [7] が遅れて届くと、いまの値と同じ並びなので終え、続く [7,2] が出る → 値の比べ（`earlier`・`mine`・`echoSeen`）をやめ、`updatedAt` の版で新旧を比べる形にした（T019、R1104・R1105）
- 本文の Architecture findings（Trivial）: 同じ uid のほかのタブが前の値を繰り返すと古い更新と取り違える・送信中に別の確定した更新を見ていても置く → どちらも版で比べることで見分けられるようになった
- 直した所: `src/data/event-store.js`（`versionOf`、`ScoreChange.version`）、`src/data/firestore-sender.js`（書く前の版を `base` で返す）、`src/data/outbox.js`、`src/data/session.js`、`tests/unit/outbox.test.js`（版で書き直し。前のコードで 5 件が落ちた）、`tests/e2e/rapid-input.spec.js`（30 秒を待たずに終わる）、spec.md（User Story 2・Edge Cases・FR-1101・FR-1103・FR-1104・FR-1112・Key Entities・Assumptions）、plan.md、research.md、data-model.md、contracts、tasks.md（T019）、CLAUDE.md、001 の research.md
- 判定し直し（印は変えない）: CHK001 — 満たす — FR-1101・FR-1104。CHK002 — 満たす — FR-1103（後に書かれた更新・30 秒）。CHK004 — 満たす — FR-1101（置き換え）・data-model.md。CHK006 — 満たす — 「前に書いた値」の言葉は使わなくなり、新旧を書き込みの時刻で決めると FR-1103・Assumptions に書いた。CHK007 — 満たす — FR-1103。CHK008 — 満たす — FR-1103。CHK010 — 満たす — FR-1105・data-model.md・contracts。CHK013 — 満たす — contracts（`observe(docId, version)`、`base`）。CHK019 — 満たす — User Story 2 のシナリオ 2。CHK020 — 満たす — シナリオ 3。CHK025 — 満たす — FR-1104・Edge Cases
- テスト: test:unit 240 件、test:rules 63 件、test:e2e 251 件通過・2 件スキップ（469 秒）

## 2026-11-30 impl-loop: PR #22 のレビュー 3 往復目

- 指摘 1 件（対応）: spec.md:142（Minor）— 「同じドキュメントへの書き込みは必ず違う時刻になる」に根拠が無い → Firestore の RPC の参照で、`REQUEST_TIME` は「サーバーが要求を処理した時刻、ミリ秒の精度」で、違う時刻になる保証は書かれていないことを確かめた。spec.md の Assumptions と FR-1103、research.md の R1104 に、出典と、同じ版のときの扱い（値がつなぎの表示と同じなら終え、違えば続ける）、最悪の場合（この書き込みの値を最大 30 秒）を書いた。順を保証する番号の項目は、データの形とルールを変えるので FR-1110 によりとらない（T020）
- 直した所: `src/data/outbox.js`（`observe(docId, version, rolls)`）、`src/data/session.js`、`tests/unit/outbox.test.js`（同じ版のテスト）、spec.md、research.md、data-model.md、contracts、tasks.md（T020）、CLAUDE.md
- 判定し直し（印は変えない）: CHK002 — 満たす — FR-1103（同じ版の扱いを足した）。CHK006 — 満たす — Assumptions（比べ方と精度と出典）。CHK008 — 満たす — FR-1103。CHK013 — 満たす — contracts（`observe(docId, version, rolls)`）。CHK026 — 満たす — Assumptions に前提の出典（REQUEST_TIME）を足した
- テスト: test:unit 241 件、test:rules 63 件、test:e2e 251 件通過・2 件スキップ（469 秒）

## 2026-11-30 impl-loop: PR #22 のレビュー 4 往復目

- 指摘 1 件（対応）: outbox.js:179（Major）— 3 往復目で足した「版が同じで値も同じなら終える」により、同じミリ秒に [7]・[7,2] が書かれたあと「1 つ戻す」の [7] が書けると、前の [7] で終えて続く [7,2] が出る → 同じ版の分岐を外し、版が `base` より新しいときだけ終える（前の状態に戻さない側。同じミリ秒では最大 30 秒残る）（T021）
- 本文の Architecture findings（Trivial）: base と同じミリ秒に、さらに別の値が書かれると、30 秒までその値が出ない → 残る誤りとして spec.md の Assumptions と research.md の R1104 に書いた（同じドキュメントへ 1 ミリ秒に 3 つの書き込みが要る。順を保証する番号の項目は FR-1110 によりとらない）
- 判定し直し（印は変えない）: CHK002 — 満たす — FR-1103（同じ版では終えない）。CHK006 — 満たす — Assumptions。CHK008 — 満たす — FR-1103。CHK013 — 満たす — contracts（`observe(docId, version)`）。CHK024 — 満たす — Edge Cases と Assumptions（30 秒で終わる場合が増えたが、受け入れる理由と最悪の場合を書いた）
- テスト: test:unit 241 件、test:rules 63 件、test:e2e 251 件通過・2 件スキップ（482 秒）
