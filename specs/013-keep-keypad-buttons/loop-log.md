# spec-loop の記録

## 2026-11-30 準備

- Issue: #23「入力パッドのボタンを押している途中に描き直されると、その入力が消える」
- ブランチ: `013-keep-keypad-buttons`（`main` の 9c00ff9 から）
- FEATURE_DIR: `specs/013-keep-keypad-buttons`
- specify 開始
- Status: #23 Backlog → In progress

## 2026-11-30 specify

- spec.md を作った（User Story 3 つ、FR-1201〜FR-1208、SC-1201〜SC-1204）。[NEEDS CLARIFICATION] は 0 件
- checklists/requirements.md: 16/16 満たす（テストと既存の決まりの名前が出る理由を Notes に書いた）
- 既定の値: 範囲は入力パッドのボタン（0〜9・まとめたボタン・「1 つ戻す」）に限る。記録する値は離した時点の状態で決める（Assumptions）
- `.specify/feature.json` は `specs/013-keep-keypad-buttons` を指す
- specify 終わり

## 2026-11-30 clarify（1 周目）

- 質問 2 件:
  - 直したあとの `input-lane` の繰り返しの回数 → 利用者の答え: 216 回（3 端末 × 72 回。推奨は 1080 回だった）。SC-1203 に反映
  - 作り直さない範囲 → 利用者の答え: 入力パッドのボタンだけ（推奨どおり）。Edge Cases と Assumptions に反映
- 残り: High 0・Medium 0・Low 0（すべて Clear）
- requirements.md: 16/16 → 16/16
- 抜ける

## 2026-11-30 plan

- plan.md、research.md（R1201〜R1208）、data-model.md、contracts/keypad.md、quickstart.md を作った
- 方針: 入力画面のレーンの表示の骨組みを 1 回だけ作り、枠の中身だけを入れ替える（入力パッドを DOM から外さない）。`keypadState`（純粋）・`createKeypad`（作る・update）・`setMarkKind` を足す。画面のテストは押下と離す間に `store.refresh()` を入れる
- spec.md の Assumptions に、幹事の修正の画面の入力パッドは範囲の外（ふるまいを変えない）と書き添えた（Issue の範囲の中。広げていない）
- 憲章のチェック: すべて合格。依存の追加なし

## 2026-11-30 checklist

- 作ったファイル: `checklists/review.md`（25 項目）。テーマ: requirements の品質、PR のレビュー向け（押下中の描き直しで入力を失わないこと、入力パッドの状態の反映、画面のテストの書き方）。テーマが引数で決まっていたので、`speckit-checklist` の質問は出さなかった
- 直した所:
  - spec.md の FR-1201: 押している途中のボタンが「一時的にでも画面から外れてはならない」を足した（CHK001）
  - spec.md の FR-1202: ボタンの中のどこ（文字・絵・名前）を押しても同じ、を足した（CHK022）
  - spec.md の FR-1207: ストライクとスペアが入れ替わる描き直しの間に絵の上を押す場合も確かめる、を足した（CHK022）
  - research.md の R1206: その確かめ方（別のページから同じ人の 1 投目を入力し、届くのを待ってから離す。スペアとして記録される）を足した
- 判定し直し: FR-1201・FR-1202・FR-1207・R1206 を根拠にする CHK001・CHK002・CHK004・CHK014・CHK022 を、直したあとの内容で判定し直した（いずれも満たす）
- 判定:
  - CHK001 — 直して満たした — FR-1201（入力パッドのボタン 3 種、置き換わらない・一時的にも外れない）
  - CHK002 — 満たす — FR-1202（1 回だけ）
  - CHK003 — 満たす — FR-1203（押せるか・ストライクとスペアの別（絵・名前・読み上げ・本数）・「1 つ戻す」）
  - CHK004 — 満たす — FR-1201・FR-1202、US1 のシナリオ 4
  - CHK005 — 満たす — FR-1205・FR-1206
  - CHK006 — 満たす — FR-1204（今投げる人・残りのピンの数、押せないなら記録しない）
  - CHK007 — 満たす — 背景（ほかの端末の入力・この端末の書き込み・送信待ちの件数の変化）
  - CHK008 — 満たす — Edge Cases の「入力パッドそのものが無くなる」
  - CHK009 — 満たす — SC-1204、quickstart.md の 5
  - CHK010 — 満たす — Clarifications、Edge Cases、Assumptions、plan の Structure Decision、R1205
  - CHK011 — 満たす — FR-1204、Assumptions、R1204
  - CHK012 — 満たす — Assumptions（修正の画面は変えない）、R1205、contracts/keypad.md の `keypad(p)`
  - CHK013 — 満たす — plan の Constitution Check、Technical Context の Constraints（2026-12-02、PR #24 のレビューのあと利用者に聞き、利用者が承認した）
  - CHK014 — 直して満たした — FR-1207、R1206（`store.refresh()` を押下と離すの間に入れ、見出しの印で描き直しを確かめる）
  - CHK015 — 満たす — US3 のシナリオ 1（3 端末とも、記録されずに落ちる）、SC-1201
  - CHK016 — 満たす — SC-1203（Emulator、workers 1、3 端末 × 72 回）
  - CHK017 — 満たす — US2 のシナリオ 1・2
  - CHK018 — 満たす — FR-1208、SC-1202、US3 のシナリオ 3
  - CHK019 — 満たす — Edge Cases の「押している途中に、ボタンの意味が変わる」
  - CHK020 — 満たす — Edge Cases、FR-1204
  - CHK021 — 満たす — Edge Cases（外へずらした・キーボード）
  - CHK022 — 直して満たした — FR-1202・FR-1207、R1203・R1206
  - CHK023 — 満たす — R1206（タッチは手での確かめ）、quickstart.md の 5
  - CHK024 — 満たす — Assumptions（実機は確かめていない）、R1201（外れて戻った要素の click は確かめていない）
  - CHK025 — 満たす — Assumptions、R1208
- 承認: review.md 25/25（すべてエージェントの判定。利用者に聞いた項目は無し）
- 利用者が決めたこと: 無し

## 2026-11-30 tasks

- tasks.md を作った（T001〜T016。US1: T002〜T006、US2: T007〜T011、US3: T012・T013、仕上げ T014〜T016）
- テストを先に書き、いまのコードで落ちることを確かめるタスク: T003（画面）、T007（ユニット）、T008（絵の上を押す画面のテスト）

## 2026-11-30 analyze（1 周目）

- 件数: CRITICAL 0・HIGH 0・MEDIUM 1・LOW 1。カバー率 100%（FR 8・SC 4）。未チェックの項目 0（外された `[x]` も無し）
- I1（MEDIUM）: `update` の規則を US1 の T004 で直に書き、US2 で `keypadState` に移す二度手間。US2 まで絵がストライク・スペアで替わらない → 基準は満たしていたが、手間が小さいので直した: `keypadState` のユニットテスト・`keypadState`・`setMarkKind` を Phase 2（T002〜T004）に移し、`createKeypad`（T007）がそれを使う形にした。番号を振り直した（T001〜T016）
- L1（LOW）: T010 の 2 つ目のブラウザーの文脈の作り方は `conflict.spec.js` の参照だけ → 直さない
- 直したのは tasks.md だけなので、チェックリストの判定し直しはしない
- 直したことで食い違いが出ていないかを見るため、もう 1 周

## 2026-11-30 analyze（2 周目）

- 未チェックの項目 0（外された `[x]` も無し）
- 件数: CRITICAL 0・HIGH 0・MEDIUM 0・LOW 1（L1 のまま）。カバー率 100%: FR-1201（T005・T008）、FR-1202（T005・T009）、FR-1203（T002・T003・T004・T007）、FR-1204（T007・T010）、FR-1205（T011・T016）、FR-1206（T011・T015）、FR-1207（T005・T010）、FR-1208（T012）、SC-1201（T006・T009）、SC-1202（T011・T013・T015）、SC-1203（T012）、SC-1204（T011・T016）
- 依存の順（Phase 2 → US1 → US2 → US3）と [P]（T002・T004・T014）に食い違い無し。憲章との食い違い無し
- 基準を満たしたので抜ける

## 2026-12-01 implement

- T002（ユニット）: `tests/unit/keypad.test.js` の 5 件が、`keypadState` が無いので落ちることを確かめた → T003 のあと 17 ファイル・246 件すべて通過
- T006（直す前の画面のテスト）: `keypad-redraw` を 3 端末で動かし、18 件すべてが落ちた（T010 の絵の上を押すテストを含む）。理由は、押した投球が記録されないこと（見出しが「1 フレーム 1 投目・残り 10 本」のまま、`rolls` が `[5]` のまま）。描き直しが起きたことの確かめ（見出しの印）は通っていた
- T007・T008: `createKeypad`・`update` と、入力画面の骨組み。最初は枠の `div` で包んだが、要素の並びが前と変わる（FR-1205）ので、前と同じ並びのまま、見出しとゲームの番号は `replaceWith` でその場で替え、スコア表と順位は前と同じ `div` の中身を替える形にした
- T009: `keypad-redraw` 18 件すべて通過（17.3 秒）
- T011: `input-lane mark-icons rapid-input conflict realtime offline-sync connection-wait auth-config-error edit-game no-null-text a11y-theme` は 184 件すべて通過（7.0 分）
- T012（1 回目、使わない）: 実行の途中で Mac が落ちた。596 件通過のあと、597 件目（`input-lane` のレーンを覚えるテスト）が 1 分の時間切れになり、そのあとは 1 件 50ms ほどで次々に落ちた（環境が壊れたためと見ている。推測）。実行を止め、残ったテスト用のサーバーを止めてから、最初からやり直した
- T012（2 回目）: `input-lane`（3 件）と `keypad-redraw`（6 件）を 3 端末 × `--repeat-each=72` で動かし、1944 件すべて通過（失敗 0、30.8 分）。`input-lane` は各テスト 216 回（SC-1203）。`playwright.config.js` に `retries` は無い
- T013: `npm run test:e2e` の全体は 269 件通過・0 件失敗・2 件スキップ（8.2 分、496 秒）。012 のあとの全体（482 秒）と、ほぼ同じ
- T014: `CLAUDE.md` の「現在の状態」に 013 と、残りの手での確かめ（T016）を足した。「実装で気をつけること」に `createKeypad`・`update`・`keypadState` と `setMarkKind` の決まりを足した
- T015: `npm run test:unit` 17 ファイル・246 件通過、`npm run test:rules` 63 件通過
- 手での確認の残り: T016（quickstart.md の 5。本物の端末で、指で押したまま待ってから離す・見た目がライトとダークで変わらない・外へずらすと記録されない）

## 2026-12-01 converge（1 周目）

- 結果: converged（CRITICAL 0・HIGH 0・MEDIUM 0・LOW 0）。tasks.md は変えていない
- 確かめた所: FR-1201〜1208、SC-1201〜1204、US1〜US3 の受け入れシナリオ、R1201〜R1208、contracts/keypad.md、憲章 8 原則
- 抜ける。手での確認の残りは T016

## 2026-12-02 PR #24 のレビュー（1 往復目）

- 指摘 3 件（すべてスレッド）
  - requirements.md の「Feature meets measurable outcomes」を、手での確認（T016）が終わるまで外す → 対応しない。仕様の品質のチェックリストで、`[x]` は要件が成功の基準を満たせる形で書かれていることを示し、実装や手での確認が終わったことではない（012 でも T017 が残ったまま `[x]`）
  - CHK013（憲章との矛盾が無いか）をエージェントの判断だけで `[x]` にした → 利用者に聞いた。答え: 利用者が承認（plan.md の Constitution Check で 8 原則すべて合格、憲章の変更・例外は無い）。CHK013 は利用者の承認による `[x]` とする
  - quickstart.md の 5 は、同じネットワークのスマホからはつながらない → 対応した。開発サーバー・Emulator・アプリの接続先が `127.0.0.1` だけであることを書き、開発機の iOS シミュレーターか、自分の Firebase プロジェクトに置いた版で確かめる手順にした（設定は変えない）
