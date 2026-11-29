# spec-loop の記録

## 2026-11-29 準備

- Issue: #13「上部の表示を整理する（幹事・参加用 QR をフッターへ、ゲームの切り替えを数字だけに）」
- ブランチ: `007-compact-header`
- FEATURE_DIR: `specs/007-compact-header`
- 段: specify 開始

## 2026-11-29 specify 終わり

- `spec.md` と `checklists/requirements.md` を作った（品質チェックは全項目を満たす）。FR-601〜FR-611、SC-601〜SC-606。
- [NEEDS CLARIFICATION] は無し。仮定: フッターは画面に固定せずページの最後に置く、フッターは 2 つのリンクだけ、トップの画面には付けない（Assumptions）。
- `.specify/feature.json` は `specs/007-compact-header` を指す。

## 2026-11-29 clarify 1 周目

- 質問 1 件。利用者が決めたこと: フッターのリンクは控えめな文字のリンクにする（44px 以上、今いる画面は太字と印）→ FR-604 を直し、FR-604a を足した。User Story 2 の受け入れ 3、Assumptions も合わせた。
- 残り: High 0・Medium 0・Low 1（印の形などの細かい見た目は計画で決める）。基準を満たしたので抜ける。
- `checklists/requirements.md` は 16/16 のまま。

## 2026-11-29 plan

- `plan.md`・`research.md`（R601〜R608）・`data-model.md`（変更なし）・`contracts/ui-header-footer.md`・`quickstart.md` を作った。憲章のチェックは全原則 ✅。
- 主な決定: フッターは `index.html` の `main` の後に置き、`main.js` の `onRoute` でルートから作る（R601）。画面に固定しないので sticky のパッドと重ならない（R602）。ゲームの切り替えは `aria-label="ゲーム n"` の番号のボタン（R606）。
- 調べて分かったこと: 通知の `--pad-height` はどこでも設定されておらず、通知は入力画面でも画面の下に出ている。spec の US3 の受け入れ 3 と FR-605 を、今の動き（変えない）に合わせて直した（R603。重なりの扱いは Issue の範囲の外）。

## 2026-11-29 checklist

- 作ったファイル: `checklists/review.md`（28 項目）。テーマ: requirements の品質、PR のレビュー向け（UI・アクセシビリティ・スマホのレイアウト）。テーマが引数で決まっていたので、`speckit-checklist` の絞り込みの質問は出さなかった（読む人は PR のレビューをする人、深さは標準）。
- 直した所:
  - spec.md の FR-602 と Edge Cases: 「読み込めない（エラー）とき」もフッターを出すことを足した（CHK002）。
  - spec.md の FR-609: 両テーマでコントラスト比 4.5:1 以上（フッターのリンク、番号のボタン）を足した（CHK025）。
  - research.md の R607: 探し方を変えずに通す既存のテストの名前を挙げた（CHK017）。
- 直した所が根拠に入る項目の判定し直し: CHK001・CHK002（FR-602）、CHK024・CHK025・CHK026（FR-609）、CHK016・CHK017・CHK024（R607）→ どれも満たす。
- 判定（すべて [x] にする）:
  - CHK001 — 満たす — FR-602（イベントの画面／トップ・見つからない画面）、US3 の受け入れ 4（レーンを選ぶ画面）
  - CHK002 — 直して満たした — FR-602・Edge Cases（読み込み中・見つからない・読み込めない）
  - CHK003 — 満たす — FR-606 が 4 つの使う所を挙げる
  - CHK004 — 満たす — FR-604、US2 の受け入れ 3
  - CHK005 — 満たす — Assumptions（フッターは 2 つのリンクだけ）
  - CHK006 — 満たす — FR-604a（下線・太字・印、色だけに頼らない）、R604（色 --mute／--ink）
  - CHK007 — 満たす — FR-603（固定しない、内容の後）、R602
  - CHK008 — 満たす — FR-606（ボタンにしない）、FR-607（並び全体が「ゲーム」と伝わる）、US4 の受け入れ 3
  - CHK009 — 満たす — FR-608（幅・高さ 44px 以上、番号 16px 以上）
  - CHK010 — 満たす — SC-601（スコア表の始まる位置を変更の前と比べる、1 行に収まる）
  - CHK011 — 満たす — FR-604（読み上げは同じ決まり、上部は塗り）、FR-604a（フッターは太字と印）
  - CHK012 — 満たす — Clarifications、FR-604a、US2 の受け入れ 3、Assumptions、契約の §2 が一致
  - CHK013 — 満たす — FR-605・US3 の受け入れ 3 と R603（通知は画面の下のまま）が一致（plan で今の動きに合わせて直した）
  - CHK014 — 満たす — FR-610（閲覧画面の案内文はそのまま正しい）
  - CHK015 — 満たす — SC-601〜SC-606 は R607 のテストか quickstart の手での確認に対応する
  - CHK016 — 満たす — SC-603、R607 の 5（途中ではパッドが見える、最後ではフッターの上端がパッドの下端より下）
  - CHK017 — 直して満たした — FR-611、SC-605、R607（対象のテストの名前を挙げた）
  - CHK018 — 満たす — Edge Cases（折り返す）、FR-608
  - CHK019 — 満たす — Edge Cases（画面の幅が広いとき）、R602
  - CHK020 — 満たす — Edge Cases（文字の大きさを大きくしたとき）
  - CHK021 — 満たす — US3 の受け入れ 4
  - CHK022 — 満たす — FR-607、R606（名前が見える文字を含む、WCAG 2.5.3）
  - CHK023 — 満たす — R604・契約の §2（「●」は aria-hidden、名前に含めない）
  - CHK024 — 満たす — R607（audit() のタップ領域の対象に footer a を足す。文字とコントラストは本文全体が対象）
  - CHK025 — 直して満たした — FR-609（両テーマで 4.5:1 以上）、憲章 VIII
  - CHK026 — 満たす — FR-609、SC-606
  - CHK027 — 満たす — Assumptions、R608、data-model.md
  - CHK028 — 満たす — plan の Structure Decision、契約の冒頭（001 の ui-screens.md の「共通」と「ゲームの切り替え」を置き換える）
- 承認: 28/28（`review.md`）。利用者に聞いた項目は無し（委任の範囲の外の判断が要る項目は無かった）。

## 2026-11-29 tasks

- `tasks.md` を作った（T001〜T021）。US2（フッター）を US1（上部を 2 つに）より先にした（上部から外す前に行き先を用意する）。画面のテストを先に書く。
- あわせて直した所: 001 の `contracts/ui-screens.md` には「共通のナビゲーション」の節が無く「全画面に共通する表示」なので、`contracts/ui-header-footer.md` の冒頭と plan.md の Structure Decision の書き方を合わせた（足す所と置き換える所を分けた）。
- 判定し直し: CHK028 — 満たす — plan の Structure Decision・契約の冒頭（直したあとも、001 の契約との関係と扱いが書かれている）。印は [x] のまま。

## 2026-11-29 analyze 1 周目

- 周の初めの確かめ: 記録で [x] にしたのにファイルで [ ] の項目は無し（`review.md` 28/28、`requirements.md` 16/16）。
- 件数: CRITICAL 0・HIGH 0・MEDIUM 1・LOW 4。未チェックの項目 0。基準を満たしたので抜ける。
- 残った MEDIUM: I1（tasks.md の冒頭の「テストを先に書く」と、T011 のあとに書く T016 の食い違い。T016 は回帰のテストと読める）。
- 残った LOW: I2（T014 は失敗を先に確かめない）、D1（T004 と T009 の aria-current の確かめが一部重なる）、C1（「読み込めない」ときのフッターのテストが無い）、C2（FR-610 にタスクが無い。変えない決まりなので不要）。
- 直した所: 無し（判定し直しも無し）。

## 2026-11-29 implement（impl-loop）

- 変える前: test:unit 189 passed、test:rules 63 passed、test:e2e 112 passed・2 skipped。
- 新しい `tests/e2e/compact-header.spec.js` を先に書き、6 件が失敗することを確かめてから実装した（analyze の I1 は、US4 のテストも実装の前に書いて解消）。
- 実装中に分かったこと: 通知は閉じるまで画面の下に固定で残るので、幹事の画面で保存したあと、フッターの「参加用 QR」が通知に隠れて押せない（`create-event.spec.js` が落ちた）。
  - 利用者が決めたこと: フッターに大きめの余白を付け、著作権の表示を置く。→ spec の Clarifications・FR-604b・US2 の受け入れ 6・Assumptions、research.md の R609、契約の §2、plan、quickstart の 11、tasks.md の T022 を足した。
  - 判定し直し（チェックリスト）: CHK005（フッターに置くもの）— 満たす — Assumptions を「2 つのリンクと著作権の表示」に直した。CHK006・CHK012 — 満たす — FR-604a はそのまま、FR-604b と契約の §2 が一致。印は [x] のまま。
- 終わったあと: test:unit 189 passed、test:rules 63 passed、test:e2e 133 passed・2 skipped。
- 手での確認の残り: T020（quickstart の手での確認 1〜11。幅 360px・iPhone SE・iPad の縦と横、ライトとダーク）。

## 2026-11-29 converge 1 周目

- 件数: CRITICAL 0・HIGH 0・MEDIUM 0・LOW 0（converged。tasks.md は変えない）。基準を満たしたので抜ける。

## 2026-11-29 PR

- DRAFT の PR #15 を作った（https://github.com/rou/firebase-bowling-score-site/pull/15）。CodeRabbit のレビューを待つ。

## 2026-11-29 PR #15 レビュー 1 往復目

- CodeRabbit の指摘 2 件（どちらも Minor）。どちらも対応した。
  - `checklists/review.md` の CHK005: 項目の文を「2 つのリンクと著作権の表示だけ」に直した（実装中に FR-604b を足したため）。判定し直し: CHK005 — 満たす — Assumptions（2 つのリンクと著作権の表示だけ）、FR-604b。印は [x] のまま（項目の文はエージェントがレビューに沿って直した）。
  - 複数行・複数件の通知がフッターのリンクを覆う: `main.js` が `#toasts` の高さを `ResizeObserver` で `--toasts-h` に書き、`.pagefoot` の下の余白を `max(96px, --toasts-h + 16px)` にした。テストを先に足して失敗を確かめた。spec の FR-604b、research.md の R609、契約の §2、tasks.md の T023 を直した。幅 360px・768px の画面のテストにも compact-header を足した。
  - 判定し直し: CHK006・CHK012 — 満たす — FR-604a・FR-604b と契約の §2 が一致。印は [x] のまま。
- テスト: test:unit 189 passed、test:rules 63 passed、test:e2e 152 passed・2 skipped。
