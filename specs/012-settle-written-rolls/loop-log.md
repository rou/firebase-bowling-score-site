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
