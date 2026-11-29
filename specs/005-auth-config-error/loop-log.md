# spec-loop の記録

## 2026-11-29 準備

- Issue: #4「本番で匿名認証が 400 で失敗し、やり直しを繰り返す」
- ブランチ: `005-auth-config-error`
- FEATURE_DIR: `specs/005-auth-config-error`
- 段: specify 開始

## 2026-11-29 specify 終わり

- `spec.md` と `checklists/requirements.md` を作った（品質チェックは全項目を満たす）。FR-401〜FR-411、SC-401〜SC-406。
- 利用者が決めたこと: 分からない種類の識別の失敗は、一時的な失敗と同じくやり直し、同じ失敗が 3 回続いたら識別子を添えて画面に出す（FR-411）。
- `.specify/feature.json` は `specs/005-auth-config-error` を指す。

## 2026-11-29 clarify 1 周目

- 質問 2 問（どちらも推奨案）:
  - 本番の 400 の原因の特定は 005 の手作業のタスクにし、結果を research.md に残す（本番の ID や設定の値は書かない）（FR-410）
  - 設定の誤りの文は、帯に短い文と「読み込み直す」ボタン、「詳しく」で確かめる設定とコードを出す（FR-404・FR-405・FR-411）
- 残り: High 0 件、Medium 0 件、Low 1 件（失敗の種類ごとの手がかりの文言は plan で決める）。基準を満たしたので抜ける。
- 品質チェック: 16/16 のまま。

## 2026-11-29 plan

- `plan.md`・`research.md`（R401〜R409）・`data-model.md`・`contracts/`（2 つ）・`quickstart.md` を作った。憲章の違反は無い。
- 利用者が伝えたこと: 本番の原因は「Authentication を始めていない」（`auth/configuration-not-found` の見込み）。research.md の R408 に
  書いた（本番のプロジェクト ID は書かない）。`error.message` の確かめと直す作業は手作業のタスクに残す。

## 2026-11-29 checklist

- `checklists/review.md`（16 項目、PR のレビュー向け、要件の品質）を作った。
- 照らして足りなかった所を spec.md に足した: FR-411 の数え直しの条件、SC-401・SC-403 の時間の起点、分からない失敗の間の幹事の操作（Edge Cases）、承認済みドメインについての仮定（Assumptions）。FR-409 (a) に「Authentication を始める」。
- 判定: 16 項目すべて満たす。
- 利用者が決めたこと: 今回は、エージェントの照合の結果どおりエージェントが [x] にしてよい（16/16 を [x]）。次回から自動にするための spec-loop の変更は、別のブランチで行う → Issue #9 を作った。

## 2026-11-29 tasks

- `tasks.md` を作った（T001〜T019。Setup 1、Foundational 5、US1 5、US2 3、US3 2、Polish 3）。手作業は T016（本番の原因の確かめと直す）と T019（見た目の確かめ）。

## 2026-11-29 analyze 1 周目

- CRITICAL 0、HIGH 0、MEDIUM 3、LOW 3。基準に届かないので直した:
  - I1（MEDIUM）: spec の Key Entities に `unknown-error` に当たる状態を足した。
  - I2（MEDIUM）: research.md の R402 に「接続の設定がプロジェクトと合わない」場合の扱いを足した（`api-key` の手がかりに、4 つの値が同じプロジェクトのものかを含める。識別が済んでしまう場合は範囲の外）。
  - U1（MEDIUM）: research.md に R410（API キーを制限するときに許すもの）を足し、tasks.md の T015 から引いた。plan.md の参照を R401〜R410 にした。
  - LOW: US1-3 の例に「Authentication を始めたか」、FR-410・FR-411 の並び、T019 に quickstart の 3（SC-405）。
- チェックリスト: spec の変更は CHK002・CHK011・CHK016 に関わるが、照らし直しても満たすまま。今回は利用者がエージェントの判定での承認を許しているので、[x] のままにした。

## 2026-11-29 analyze 2 周目

- CRITICAL 0、HIGH 0、MEDIUM 0、LOW 1（README の節の名前の揺れ → spec を「識別に失敗したとき」に揃えた）。
- チェックリストの未チェック 0 件（requirements 16/16、review 16/16）。基準を満たしたので終わる。

## 2026-11-29 implement（impl-loop）

- T001〜T015・T017・T018 を終えた。新しいモジュールは `src/data/auth-errors.js`・`src/data/auth-status.js`（`authStatus` の 1 つだけの実体もここ。UI が `firebase.js` を読まないため）。
- テスト: test:unit 187 件通る、test:rules 63 件通る、test:e2e 112 件通る・2 件スキップ（もとからある ranking の、iPad 横向きだけのテスト）。新しい画面のテストは tests/e2e/auth-config-error.spec.js の 7 件。
- 手での確認の残り: T016（本番で `accounts:signUp` の `error.message` を確かめ、Authentication を始めて匿名を有効にし、research.md の R408 に書く）、T019（360px・768px、ライト・ダークでの帯の見た目、README の手順での新しいプロジェクトの確かめ）。

## 2026-11-29 converge 1 周目

- CRITICAL 0、HIGH 0、MEDIUM 0、LOW 1（F1: 帯の `role="alert"` を描き直すたびに作り直していた）。基準は満たすが、手間が小さいので T020 として足して直した。
- テスト: test:unit 187、test:rules 63、test:e2e 112 通る・2 スキップ（もとから）。

## 2026-11-29 PR

- DRAFT の PR #10 を作った（`baa8f8e` まで push）。

## 2026-11-29 レビュー 1 往復目

- CodeRabbit の指摘 2 件（Minor）、どちらも対応した（`4a18d0e`）:
  - tasks.md の T016: 本番のコードを 2 つに決めつけず、実際のコードを書いて原因に応じて直す手順にした（スレッド 4730220895。CodeRabbit が先に解決済みにしていた）
  - src/firebase.js: 識別が済んだあとで `null` を知らされると、やり直さない後戻り → `authStatus.lost()` を足した（スレッド 4730220896、解決した）
- テスト: test:unit 189、test:rules 63、test:e2e 112 通る・2 スキップ（もとから）。

## 2026-11-29 レビュー 2 往復目・終わり

- HEAD `4a18d0e` へのレビューで、新しい指摘は無い。open 0、waiting 0。
- 合計: 2 往復、指摘 2 件（2 件とも対応、対応しないものは 0）。PR は DRAFT のまま。この記録はコミットしていない（push するとレビューがもう 1 周始まるため）。
- 手での確認の残り: T016、T019。
