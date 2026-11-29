# spec-loop の記録

## 2026-11-30 05:28 準備
- Issue: #12「入力パッドのストライク・スペアのボタンが記号（X・/）だけでわかりにくい」
- ブランチ: 010-keypad-mark-labels（main 27bc39d から）
- FEATURE_DIR: specs/010-keypad-mark-labels
- specify 開始
- Status: #12 Todo → In progress

## 2026-11-30 specify 終わり
- spec.md（FR-901〜FR-909、SC-901〜SC-904、US1〜US3）、checklists/requirements.md（16/16）
- 既定の案: 押せないときは「X ストライク」を押せない見た目で、スコア表の近くの説明は置かない（clarify で確かめる）

## 2026-11-30 clarify 1 周目
- 質問 6 問（スコア表の扱い・絵の用意・ボタンの表示・押せないとき・凡例・憲章）。最初の「押せないとき」の質問に、利用者が「スコア表の表記にも関わるのでは」と返したので、範囲から聞き直した
- 利用者が決めたこと: スコア表の記号も変えて絵にする（Issue の「今のまま」を改める）／線だけの簡単な絵を新しく描く／ボタンは絵＋名前／押せないときはストライクの絵＋名前／凡例は閲覧と入力の表の下／憲章 VIII を「記号 (X、/) か、形で見分けられる絵で示す」に改める
- spec.md を書き直した（FR-901〜FR-915、SC-901〜SC-905、US1〜US4、Clarifications）
- 残り: High 0・Medium 0（絵の形・文字の大きさは Low。計画で決める）→ 抜ける
- requirements.md: 16/16 のまま

## 2026-11-30 憲章の改定（clarify の決定による）
- `/speckit-constitution` で 2.1.1 → 2.2.0（MINOR）。原則 VIII を「記号 (X、/) か、形で見分けられる絵でも示す」に。改定履歴・Sync Impact Report を更新
- CLAUDE.md の「日本語の UI」の行をそろえた

## 2026-11-30 plan
- plan.md・research.md（R901〜R907）・data-model.md・contracts/mark-icons.md（M1〜M6）・quickstart.md
- 決めたこと: 絵は星（ストライク）と `/` の向きの三角（スペア）、createElementNS で描く。frameMarks は変えない。ボタンの名前は幅 600px 以下で 14px（R903）。凡例は画面に 1 つ
- spec.md をそろえた: FR-906（押せないときの読み上げを「ストライク（10 本）」に）、FR-909・US2 の 4・SC-902（凡例は画面に 1 つ、表が無いときは出さない）
- 憲章の確かめ: 違反なし

## 2026-11-30 checklist
- ファイル: checklists/review.md（24 項目。テーマ: requirements の品質、PR のレビュー向け。ボタンの状態・マス・凡例・収まり・読み上げ・テーマ・憲章 2.2.0・テストの確かめ方）。テーマの質問は、入力で決まっているので出さなかった
- 直した所: なし（plan の段で spec の FR-906・FR-909・SC-902 をそろえ済み）
- 判定（[x] にする）:
  - CHK001 — 満たす — FR-902〜FR-906、data-model §2 の表
  - CHK002 — 満たす — FR-907、data-model §1 の表
  - CHK003 — 満たす — FR-907（閲覧・入力・幹事の修正）、FR-909、Assumptions（修正の画面に凡例なし）
  - CHK004 — 満たす — R901（星と / の向きの三角、塗り）
  - CHK005 — 満たす — FR-909（画面に 1 つ、複数レーン・表が無いとき）、contracts M3
  - CHK006 — 満たす — contracts M4（絵 26/22/18px、名前 16/14px）、R903
  - CHK007 — 満たす — FR-910、R906（boundingBox・名前の高さ 1 行分・横のずれ 0）
  - CHK008 — 満たす — contracts M5（ボタン --accent-ink、マス --accent、凡例 --ink、押せないときは同じ見た目）
  - CHK009 — 満たす — FR-908 の例、data-model §3
  - CHK010 — 満たす — Clarifications の 1 問目、Edge Cases・FR-907 に「今のまま」の古い文が無い（grep で確かめた）
  - CHK011 — 満たす — FR-904・FR-906・data-model §2 がそろう
  - CHK013 — 満たす — 憲章 VIII（2.2.0）・FR-915・CLAUDE.md 76〜77 行が同じ趣旨
  - CHK014 — 満たす — Edge Cases の「キーボードでの入力」（キーの名前なので変えない）、FR-905
  - CHK015 — 満たす — SC-902（ストライク・スペアを含むゲームの閲覧・入力の表）
  - CHK016 — 満たす — SC-903 と FR-910 の端末・要素がそろう
  - CHK017 — 満たす — R906（input-lane・viewer-layout・offline-sync、edit-game は変えない見込み）、plan の Source Code
  - CHK018 — 満たす — US1 の 3、US2 の 3、Edge Cases の 10 フレーム目
  - CHK019 — 満たす — Edge Cases の「入力中のマスと選ばれた行」、theme.css の accent/sel の対比（R904）
  - CHK020 — 満たす — Edge Cases の「描き直し」
  - CHK021 — 満たす — FR-906（ボタン）、FR-908（マスは td の aria-label、絵は aria-hidden。R904）、FR-909（凡例の絵は飾り）
  - CHK022 — 満たす — FR-912、R902（createElementNS、定数のパス）
  - CHK023 — 満たす — FR-911、R904（ライト 5.3〜5.9:1、ダーク 4.9〜6.7:1）
  - CHK024 — 満たす — FR-913、Assumptions、R907、plan の Structure Decision
- 利用者に聞く: CHK012（ボタンの名前の 14px と憲章 I の「本文 16px 以上」。憲章の解釈に関わるので委任の範囲の外）
- CHK012 の答え: 「補助なら 12px でもよく、表示崩れを避けるためできるだけ小さくしたい。憲章は補助的なテキストの 16px 未満を許容するとしたい」
  - 直した所: 憲章の原則 I に「意味がほかの手段でも伝わる補助の文字は 16px 未満でよい。その場合も 12px 以上」を足した（2.2.0 にまとめた。下限 12px はエージェントが決めた。利用者の「12px でもよい」に合わせた）。CLAUDE.md の「本文は 16px 以上」の行、spec（Clarifications・FR-902・FR-915・Assumptions）、research R903、contracts M4、plan の Constitution Check を 12px にそろえた
  - CHK012 — 直して満たした（利用者の決定による） — 憲章 2.2.0 の I、R903、plan の Constitution Check（名前 12px、凡例 16px）
- 判定し直し（直した所が根拠に入る項目）: CHK006 — 満たす — contracts M4（名前 12px）。CHK013 — 満たす — 憲章 I・VIII と CLAUDE.md 75〜78 行、FR-915 がそろう。CHK001 — 満たす — 変わらず。印は変えない
- 承認: review.md 24/24（うち CHK012 は利用者の答えによる）

## 2026-11-30 tasks
- tasks.md: T001〜T023（Setup 1、Foundational 4、US1 4、US2 6、US3 2、US4 2、Polish 4。T023 は手での確認）

## 2026-11-30 analyze 1 周目
- 件数: CRITICAL 0・HIGH 0・MEDIUM 2・LOW 1。チェックリストの未チェック 0（利用者が外した [x] は無い）
  - M1（Inconsistency）: spec の Assumptions の絵の例（倒れたピン）が R901（星・三角）と食い違う → Assumptions を R901 に合わせた
  - M2（Coverage）: FR-911 と Edge Cases の「入力中のマスと選ばれた行」の、絵（文字でない）の対比を確かめるタスクが無い → T019 に、絵の塗りと背景の対比 3:1 以上のテストを足した
  - L1（Terminology）: 「線で描く」と R901 の「塗りだけ」 → FR-901 と Edge Cases の言い方を「図形」にそろえた
  - FR-915 は spec-loop の中で済ませた（憲章 2.2.0・CLAUDE.md）ので、タスクは要らない
- 判定し直し: CHK004 — 満たす — Assumptions が R901 を指すようになっただけ（印は変えない）。CHK023 — 満たす — 根拠は変わらず、T019 で確かめが増えた（印は変えない）

## 2026-11-30 analyze 2 周目
- 件数: CRITICAL 0・HIGH 0・MEDIUM 0・LOW 1（C1: FR-915 にタスクが無いが、spec-loop の中で済ませた）。チェックリストの未チェック 0、利用者が外した [x] は無い → 抜ける

## 2026-11-30 impl-loop: implement
- T001〜T022 を終えた。新しい src/ui/components/mark-icon.js（markKind・markIcon・markLegend）、keypad.js・scoresheet.js・viewer.js・input.js・layout.css を変えた
- テスト: tests/unit/mark-icon.test.js（先に書いて失敗を確かめた）、tests/e2e/mark-icons.spec.js（新しい。playwright.config.js の layoutSpecs に足して w360・w768 でも動かす）。input-lane・viewer-layout・offline-sync を data-mark の確かめに直した。a11y-theme の監査に、data-aux-text の補助の文字は 12px 以上でよい、を足した（憲章 2.2.0 の I）
- 途中の失敗: 凡例の `-` を <b> にしたら no-null-text（名前の HTML が太字にならない）に引っかかった → <span class="mark-legend-dash"> にした
- 決めたこと: 凡例の絵と `-` は、マスと同じ --accent（contracts M5 を直した）
- 結果: test:unit 226 passed、test:rules 63 passed、test:e2e 226 passed・1 failed・2 skipped（ipad-portrait の input-lane でキーボードの `/` が 1 回効かなかった。同じテストを ipad-portrait で 5 回くり返して 15 passed。たまたま落ちたとみなす）
- 手での確認の残り: T023（quickstart.md の手での確認 1〜5。幅 360px・iPhone SE、ライトとダーク）

## 2026-11-30 impl-loop: converge 1 周目
- converged。CRITICAL 0・HIGH 0・MEDIUM 0・LOW 1（F1 unrequested: playwright.config.js の layoutSpecs に mark-icons を足した。plan の Source Code に無いが、T018 の「全端末で動かす」に要る）。tasks.md は変えない
