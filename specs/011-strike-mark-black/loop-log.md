# spec-loop の記録

## 2026-11-30 準備

- Issue: #19「ストライクとスペアの表示調整」
- ブランチ: `011-strike-mark-black`（`main` の aee5e70 から）
- FEATURE_DIR: `specs/011-strike-mark-black`
- specify 開始
- 利用者が決めたこと: 010 はマージ済み（手元の main が古かったため、fetch して main から切った）
- 参考の画像（mk_strike.png）: 正方形を 2 本の対角線で区切り、左右の三角を黒く塗った蝶ネクタイ形の印
- Status: #19 Backlog → In progress

## 2026-11-30 specify

- spec.md と checklists/requirements.md を作った（要件 FR-1001〜1009、SC-1001〜1004）
- 品質のチェックリストは全項目を満たす。[NEEDS CLARIFICATION] は無し（「黒」の解釈と入力パッドのボタンの扱いは Assumptions に置き、clarify で確かめる）
- `.specify/feature.json` は `specs/011-strike-mark-black` を指す
- specify 終わり

## 2026-11-30 clarify（1 周目）

- 質問 3 問（利用者が答えた）:
  - 「黒」をダークでどう出すか → その場所の文字の色に合わせる
  - 入力パッドの兼ねたボタンの赤い背景 → 0〜9 のボタンと同じ見た目にする（FR-1004a を足した）
  - ストライクの印の外枠 → 描かない（左右の三角だけ）
- 直した所: spec.md の Clarifications、US1・US2（受け入れ 6・7 を足した）・US3、Edge Cases、FR-1001・FR-1004a・FR-1009、SC-1002、Assumptions
- 残り: High 0・Medium 0・Low 0（分類はすべて Clear）。requirements.md は 16/16 のまま
- 抜ける（基準を満たす）

## 2026-11-30 plan

- plan.md・research.md（R1001〜R1005）・data-model.md・contracts/mark-icons.md・quickstart.md を作った
- 憲章のチェックは全項目合格。依存・有料の機能・データ・ルールの変更は無し
- 決めたこと: ストライクのパス `M2 2 L12 12 L2 22 Z M22 2 L12 12 L22 22 Z`、色は `--ink` を受け継ぐ（`.mk.hit`・凡例・`.keys button.big` の赤を外す）、形は `isPointInFill` で確かめる

## 2026-11-30 checklist

- 作ったファイル: `checklists/review.md`（24 項目。テーマ: requirements の品質、PR のレビュー向け。絵の形・色・兼ねたボタン・テーマ・小さな画面）
- checklist の質問: 入力でテーマ・相手・深さが決まっていたので、出さなかった
- 直した所: spec.md の FR-1001（対象のスコア表に「閲覧・入力・幹事の修正」を足した。CHK001）、背景（兼ねたボタンの赤もやめることと、ほかの強調の色を残す理由を足した。CHK012）
- 判定し直し: FR-1001 を根拠にする CHK005・CHK009 は、直したあとも満たす
- 判定（すべて [x] にする）:
  - CHK001 — 直して満たした — FR-1001 に閲覧・入力・幹事の修正を足した。FR-1003 とそろう
  - CHK002 — 満たす — Assumptions の「色を変えるのは…ほかの強調の色は変えない」
  - CHK003 — 満たす — FR-1004a（押せるとき・押せないとき）、US2 の受け入れ 7
  - CHK004 — 満たす — FR-1002
  - CHK005 — 満たす — FR-1001（左右の三角を塗る、上下を塗らない、外枠なし）
  - CHK006 — 満たす — Clarifications の 1 問目、FR-1003、Assumptions
  - CHK007 — 満たす — FR-1004a（背景・枠・絵と名前の色を同じ、大きさ・置き場所・2 段は変えない）
  - CHK008 — 満たす — Edge Cases の「塗らない面」
  - CHK009 — 満たす — data-model の 1、research の R1001
  - CHK010 — 満たす — FR-1003〜1004a、data-model の 2、contracts の M5'
  - CHK011 — 満たす — FR-1008、contracts の M7、plan の Structure Decision
  - CHK012 — 直して満たした — 背景に兼ねたボタンの決定と、残す強調の理由を足した
  - CHK013 — 満たす — SC-1001、research の R1004（塗りの中・外の点）、data-model の 1
  - CHK014 — 満たす — SC-1002、R1004
  - CHK015 — 満たす — FR-1005
  - CHK016 — 満たす — US2 の受け入れ 3、US3 の受け入れ 1
  - CHK017 — 満たす — FR-1002、Edge Cases の「ストライクとスペアの見分け」「0 本と数字」
  - CHK018 — 満たす — Edge Cases の「入力パッドの兼ねたボタン」
  - CHK019 — 満たす — FR-1006、US3
  - CHK020 — 満たす — US2、FR-1005、SC-1002
  - CHK021 — 満たす — FR-1008、US1 の受け入れ 5
  - CHK022 — 満たす — FR-1007、R1005
  - CHK023 — 満たす — Assumptions の「憲章は変えない」、plan の Constitution Check の VIII
  - CHK024 — 満たす — FR-1009、SC-1004
- 承認: review.md 24/24。利用者に聞いた項目は無し

## 2026-11-30 tasks

- tasks.md を作った（T001〜T012。US1: 2、US2: 4、US3: 1、Setup 1、Polish 4）
- plan.md の Testing を直した: unit は `environment: 'node'` で DOM が無いので、形のテストは e2e だけにする

## 2026-11-30 analyze（1 周目）

- CRITICAL 0・HIGH 0・MEDIUM 1・LOW 1。カバー率 100%（要件 14／タスク 12）。チェックリストの未チェック 0
- MEDIUM E1（幹事の修正の画面の形と色を確かめるタスクが無い）: 手間が小さいので tasks.md の T002・T004 に足した（tasks.md だけなので、判定し直しはしない）
- LOW F1（Dependencies の言い回し）: 直さない
- 抜ける（基準を満たす）

## 2026-11-30 終わり

- 完了: clarify 1 周（H0/M0）、analyze 1 周（C0/H0/M1→直した、L1 残り）、review.md 24/24
- 次: /impl-loop

## 2026-11-30 impl-loop: implement

- T001〜T011 を終えた。T012（手での確認）は利用者が行う（手での確認の残り）
- 先に書いたテスト（T002・T004）が、直す前に落ちることを確かめた（ストライクの (5,12) が塗りの外、マスの色が --accent）
- 直した所: `mark-icon.js` の `PATHS.strike`、`layout.css`（`.fr .mk.hit`・凡例・`.keys button.big` の赤を外した）、`theme.css` のコメント、`CLAUDE.md`
- 形のテストは、入力パッドのボタンを押した直後の描き直しで種類が一時的に変わることがあったので、種類と形をまとめて `expect.poll` で待つ形にした
- テスト: test:unit 226 件通過、test:rules 63 件通過、test:e2e 241 件通過・2 件スキップ・1 件失敗（input-lane のすばやい続けての入力。下記）
- 不安定なテスト: `input-lane`（と 010 の `mark-icons` の 10 フレーム目のテスト）が、まれに入力を取りこぼして落ちる。`main`（aee5e70）でも同じテストを 72 回まわして 4 回落ちたので、この変更の前からある。単独では 40/40 通った

## 2026-11-30 impl-loop: converge（1 周目）

- 指摘 0 件（CRITICAL 0・HIGH 0・MEDIUM 0）。tasks.md は変えない。抜ける
- 手での確認の残り: T012（quickstart.md の手での確認）

## 2026-11-30 impl-loop: PR #20 のレビュー 1 往復目

- 指摘 4 件（すべて対応）:
  - CLAUDE.md: 「自動のテストはすべて通る」を、単体・ルールは通る／画面のテストは前からあるまれな失敗がある、に分けた
  - checklists/requirements.md の Notes: clarify で決めたこと（兼ねたボタンは 0〜9 と同じ見た目など）に合わせた
  - spec.md の SC-1003: 対比 3:1 の範囲を FR-1005 と同じ（押せないボタンは対象の外）にした。チェックリストの項目は SC-1003 を根拠にしていないので、判定し直しは要らない
  - tasks.md の T011: 全体の test:e2e をもう一度まわし、242 件通過・2 件スキップ・失敗 0 を得た（T011 はこの記録で完了）
- テスト: test:unit 226 件通過、test:rules 63 件通過、test:e2e 242 件通過・2 件スキップ
