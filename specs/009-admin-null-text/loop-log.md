# spec-loop の記録

## 2026-11-29 準備

- Issue: #11「幹事画面に「null」という文字が表示される」
- ブランチ: `009-admin-null-text`
- FEATURE_DIR: `specs/009-admin-null-text`
- specify 開始
- Status: #11 Todo → In progress

## 2026-11-29 specify

- `spec.md` を作った（User Story 2 件、FR-801〜806、SC-801〜804）。番号は 008 の 7xx の次の 8xx。
- 直し方は Issue の案 2（共通の入れ替えの決まりを足して各画面を置き換える）を Assumptions で基本にした。
- `checklists/requirements.md`: 16/16 満たす。
- `.specify/feature.json` は `specs/009-admin-null-text` を指す。
- specify 終わり

## 2026-11-29 clarify 1 周目

- 質問 1 件。利用者が決めたこと: 直し方は案 2（共通の入れ替えの関数、全画面と状態の帯を置き換え）。画面のテストは幹事画面の 4 通りに加え、閲覧・入力・参加用 QR の本文も確かめる。
- 直したこと: Clarifications を足し、FR-805 と Assumptions を答えに合わせた。
- 残り: High 0・Medium 0・Low 0（分類はすべて Clear）。`requirements.md` 16/16 のまま。
- 抜ける（基準を満たした）。

## 2026-11-29 plan

- `plan.md`・`research.md`（R801〜R806）・`data-model.md`（変更なし）・`contracts/dom-children.md`・`quickstart.md` を作った。
- 設計: `src/ui/dom.js` に `childList()`（DOM に頼らない子の整え方）と `setChildren()` を足し、`el()` も `childList()` を通す。
  `replaceChildren(` の 15 か所（幹事 3・閲覧 3・入力 4・参加用 QR 2・状態の帯 2・フッター 1）を置き換える。
- ユニットテストは `node` の環境のまま（jsdom などの依存を足さない。R804）。画面のテストは `no-null-text.spec.js`（R805）。
- spec.md: FR-804・SC-804 の対象にフッターを足した（`main.js` の `replaceChildren` も同じく置き換えるため）。
- 憲章のチェック: 違反なし。

## 2026-11-29 checklist

- 作ったファイル: `checklists/review.md`（20 項目。テーマ: requirements の品質、PR のレビュー向け。直す範囲・入れ替えの決まり・置き換える所・テストの範囲・変えないもの）。テーマは入力で決まっていたので、`speckit-checklist` の質問は無し。
- 直したこと:
  - spec.md FR-801: 「「null」など」を「意味の無い文字（「null」「undefined」）」にした（CHK006）。
  - spec.md FR-803・US2・Assumptions: 「偽の値」を「偽（false）」と書き、0 と空の文字が飛ばす値に入らないことを明確にした（CHK008。falsy 全体と読めて、「0 と空の文字は飛ばさない」と食い違って見えたため）。
  - spec.md FR-806: ユニットテストの対象から「HTML として解釈されない」「前の中身が消える」を外し、画面のテストで確かめると書いた（CHK013。research.md の R804 と食い違っていたため）。research.md R805 に、その 2 つの確かめ方（4・5）を足した。
  - 判定し直し: FR-803 を直したので CHK005・CHK007・CHK008 を、FR-806・R805 を直したので CHK013 を、判定し直した（どれも満たす）。
- 判定:
  - CHK001 — 満たす — FR-801 に 2 か所を列挙
  - CHK002 — 満たす — FR-802
  - CHK003 — 満たす — FR-804（画面・状態の帯・フッター）、Plan §Scale/Scope と R803 に 15 か所をファイルごとに数えた
  - CHK004 — 満たす — Plan §Structure Decision・R803 の「対象の外」・contracts の「使う所」に、対象の外と理由
  - CHK005 — 満たす — FR-803（null・undefined・false を飛ばし、0 と空の文字は飛ばさない）
  - CHK006 — 直して満たした — FR-801・SC-802 で「null」「undefined」と定義
  - CHK007 — 満たす — FR-803（並びの順、要素はそのまま、文字は HTML として解釈しない）
  - CHK008 — 直して満たした — FR-803 と contracts の `childList` の表が一致（false だけを飛ばす偽の値とした）
  - CHK009 — 満たす — Clarifications の答えが FR-804・FR-805・Assumptions に反映
  - CHK010 — 満たす — spec FR-804、plan、R803、contracts の対象が一致（15 か所）
  - CHK011 — 満たす — US1 のシナリオ 1〜4
  - CHK012 — 満たす — SC-804 と contracts・quickstart の `grep` の確かめ方
  - CHK013 — 直して満たした — FR-805・FR-806 と R804・R805 で分担が一致
  - CHK014 — 満たす — US1 のシナリオ 5、R805 の 2
  - CHK015 — 満たす — Edge Cases「読み込み中・イベントが見つからない」
  - CHK016 — 満たす — Edge Cases「メンバーや家族の名前が「null」」
  - CHK017 — 満たす — Edge Cases「監視の更新で描き直したとき」、Plan §Constraints
  - CHK018 — 満たす — Assumptions、Plan §Constitution Check
  - CHK019 — 満たす — Plan §Technical Context、R804
  - CHK020 — 満たす — Assumptions（`tests/e2e/fixtures.js` の `seedEvent` に `expired` があることを確かめた）
- 承認: review.md 20/20（すべてエージェントの判定。利用者に聞いた項目は無し）。`requirements.md` 16/16 のまま。

## 2026-11-29 tasks

- `tasks.md` を作った（T001〜T015。Setup 1、Foundational 2、US1 2、US2 7、Polish 3）。テストを先に書く（T002・T004・T006）。

## 2026-11-29 analyze 1 周目

- 周の初め: 未チェック 0 件、利用者が外した `[x]` 無し。
- 件数: CRITICAL 0・HIGH 0・MEDIUM 1・LOW 3。
- 直したこと（基準の内だが手間が小さいので直した）:
  - F1（MEDIUM）: spec.md の Edge Cases「状態の帯・通知」を、通知は対象の外（R803 と同じ）と直した。
  - F2（LOW）: plan.md の Source Code に CLAUDE.md（T013）を足した。
- 残した LOW: C1（読み込み中の自動のテストが無い）、C2（入力中の値が残ることは手での確認と既存の e2e）。
- 判定し直し: CHK004 — 満たす — spec の Edge Cases にも対象の外（通知）と理由が書かれた（印は [x] のまま）。CHK003 — 満たす — plan の構成に CLAUDE.md を足しても、置き換える所の列挙は変わらない（印は [x] のまま）。
- 直したので、もう 1 周。

## 2026-11-29 analyze 2 周目

- 周の初め: 未チェック 0 件、利用者が外した `[x]` 無し。
- 件数: CRITICAL 0・HIGH 0・MEDIUM 0・LOW 2（C1・C2 は繰り越し）。
- 抜ける（基準を満たした。チェックリストの未チェック 0）。

## 2026-11-29 終わり

- clarify 1 周（H0/M0）、analyze 2 周（最終 C0/H0/M0/L2）。review.md 20/20、requirements.md 16/16。
- 次の一手: `/impl-loop`

## 2026-11-29 implement（impl-loop）

- T001〜T014 を終えた。変える前: unit 214・rules 63・e2e 152 通過（2 スキップ）。
- テストを先に書いて失敗を確かめた: `tests/unit/dom-children.test.js` は 9 件失敗（関数が無い）。`tests/e2e/no-null-text.spec.js` は 5 件失敗（幹事画面の 3 通り・描き直し・レーンを選ぶ画面）。
- 実装の段でわかったこと: 入力画面のレーンを選ぶ画面（`renderPicker`）でも、見つからないレーンの案内の場所に `null` が渡り、「null」が出ていた。spec.md の背景と US2、tasks.md の T006 に書いた（FR-804 の置き換えで直る範囲）。
- `src/ui/dom.js` に `childList()`・`setChildren()` を足し、`replaceChildren(` の 15 か所を置き換えた。CLAUDE.md に決まりを足した。
- 変えたあと: unit 223・rules 63・e2e 182 通過（2 スキップ）。
- 手での確認の残り: T015（quickstart.md の「手での確認」の 1〜4）。

## 2026-11-29 converge 1 周目

- 件数: CRITICAL 0・HIGH 0・MEDIUM 0・LOW 0（Converged。tasks.md は変えていない）。手での確認の残り T015 は数えない。
- 抜ける。
