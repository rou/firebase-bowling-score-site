# spec-loop の記録

## 2026-11-29 準備

- Issue: #8「loop 系のスキルで Issue の Status（GitHub Projects）を自動で更新する」
- ブランチ: `008-project-status-sync`（`main` の c529e83 から）
- FEATURE_DIR: `specs/008-project-status-sync`
- 利用者が決めたこと: 作業ツリーに残っていた `specs/007-compact-header/loop-log.md` の追記は捨てる。あわせて、impl-loop の
  終わりの結果を `loop-log.md` に書かないようにする（ef2a616。PR のコメントだけを残す）。
- specify 開始

## 2026-11-29 specify

- `spec.md` と `checklists/requirements.md`（16 項目すべて満たす）を作った。`.specify/feature.json` は 008 を指す。
- 調べたこと: トークンにはすでに `project` スコープがある。rou にもリポジトリにも Project は 0 件で、Issue #8 もどの Project にも
  載っていない。一方、リポジトリでは Issue そのものの Status（public preview）が使え、選択肢は Backlog / Todo / In progress /
  In review / Done / Not planned / Duplicate。マージで閉じた #13・#9 は Done になっている。`gh issue edit` に Status の
  指定は無い（gh 2.96.0）。GraphQL に `setIssueStatus` と `Repository.planningStatuses` がある。
- 利用者が決めたこと: 「Issue が複数の Project に載っているとき」の問いに「Issue のステータスのみ変える」。Projects は使わず、
  Issue そのものの Status を変える（Issue の文の Projects から変えた。Clarifications に記録）。
- specify 終わり

## 2026-11-29 clarify（1 周目）

- 質問 1 件。Q: 打ち切り・失敗のとき Status を戻すか → A: そのまま残す（FR-713、Edge Cases に追記）。
- 自分で直したこと: FR-703 の impl-loop の Issue 番号の出どころを、今の impl-loop が PR の `Closes #N` に使う spec.md の Input に
  そろえた（loop-log.md からではなく）。FR-709 に「閉じた Issue の選択肢は付けない」を足した（impl-loop の「Issue を閉じない」と合わせる）。
- 残り: High 0、Medium 0、Low 1（権限を足す手順をスキルと README のどちらに書くか。計画の段で決める）。
- requirements.md: 16/16 のまま。
- 抜ける（High 0・Medium ≤1）。

## 2026-11-29 plan

- 作ったもの: plan.md、research.md（R701〜R709）、data-model.md、contracts/issue-status-script.md（D1〜D15）、contracts/loop-skills.md（C1〜C8）、quickstart.md（V0〜V3）。
- 調べたこと: GitHub の changelog（2026-11-23、Issue statuses の public preview）。「開いた PR を Issue に結び付けると In review になる」の
  自動の動きがある。Status を変えるのに要る権限は文書に無いので、`viewerCanSetStatus` で確かめる（R705）。`project` スコープは要らない。
- 決めたこと: 判定と読み書きは共有のスクリプト `.claude/skills/spec-loop/issue-status.mjs`（判定は純粋関数で Vitest の unit で確かめる。R706）。
  権限を足す手順はスクリプトの `hint` と手順書に書き、README には書かない（R708。clarify の Low を片付けた）。
- 憲章のチェック: 違反なし。依存の追加なし。

## 2026-11-29 checklist

- 作ったファイル: `checklists/review.md`（24 項目。テーマ: requirements の品質、PR のレビュー向け。節目・飛ばす条件・記録と報告・承認の範囲・スクリプトの判定）。
  テーマは引数で決まっていたので、`speckit-checklist` の質問は出さなかった。
- 直した所:
  - spec.md の Key Entities: 「Issue の Status」を GitHub Projects の Status と別のものと定義（CHK010）。
  - spec.md の Edge Cases: DRAFT の PR を作った時点で GitHub が自動で In review にしていた場合は「すでにその値」（CHK013）。
  - spec.md の FR-714 を足した: 2 つのスキルの承認の範囲に、Status を変えることを明記する（CHK021）。contracts/loop-skills.md の C8 に FR-714 を足した。
  - quickstart.md に「成功の基準と確かめ方の対応」の表を足した（SC-705 の確かめ方を含む。CHK016）。
- 判定:
  - CHK001 — 満たす — FR-701（ブランチを切ったあと・specify の前）、契約 C1（1 の 4）
  - CHK002 — 満たす — FR-702、US2 の AS3
  - CHK003 — 満たす — FR-703（spec.md の Input の `Closes #N`、拾えなければ飛ばして記録）
  - CHK004 — 満たす — FR-706 の列挙、data-model §3・§4
  - CHK005 — 満たす — R705（`gh auth refresh -h github.com -s repo`、fine-grained は Issues の Read and write）
  - CHK006 — 満たす — data-model §5、R708、契約 C5
  - CHK007 — 満たす — Edge Cases（開いた選択肢の表示順）、R704
  - CHK008 — 満たす — Edge Cases、R703、data-model §2
  - CHK009 — 満たす — 契約 issue-status-script の終了コード（引数の誤りだけ 2）、契約 C4
  - CHK010 — 直して満たした — Key Entities に Projects の Status との違いを足した
  - CHK011 — 満たす — 背景・Clarifications・Assumptions、R701・R703・R705
  - CHK012 — 満たす — FR-709 の理由、R704
  - CHK013 — 直して満たした — Edge Cases に自動の In review を足した。R707
  - CHK014 — 満たす — R708（impl-loop は 4 のブロックに書く）、契約 C5
  - CHK015 — 満たす — R706、plan の Source Code、契約 C1・C3
  - CHK016 — 直して満たした — quickstart の対応の表
  - CHK017 — 満たす — 契約 issue-status-script の D1〜D15
  - CHK018 — 満たす — US1 の AS2、契約 C1
  - CHK019 — 満たす — FR-701（再開では変えない）、FR-713、契約 C2・C6
  - CHK020 — 満たす — Edge Cases（preview の変更）、契約 D14
  - CHK021 — 直して満たした — FR-714 を足した。R709、契約 C8
  - CHK022 — 満たす — FR-710、SC-705、plan の Performance Goals（読む 1 回・書く 0〜1 回）
  - CHK023 — 満たす — plan の Technical Context（gh 2.96 以上・Node 20 以上、依存を足さない）、FR-712
  - CHK024 — 満たす — Assumptions の 1 つ目
- 判定し直し: 直した所が根拠に入る CHK004・CHK011・CHK019 を見直した。変わらず満たす。
- 承認: review.md 24/24（利用者に聞いた項目なし）。requirements.md は 16/16 のまま（FR-714 を足しても実装の詳細は入っていない）。

## 2026-11-29 tasks

- tasks.md を作った（T001〜T020。Setup 1、Foundational 4、US1 4、US2 3、US3 2、Polish 6）。手での確認は T019・T020。

## 2026-11-29 analyze（1 周目）

- CRITICAL 0、HIGH 0、MEDIUM 0、LOW 3。checklists の未チェック 0 件（requirements.md 16/16、review.md 24/24）。
  - I1（LOW）: T012 は Status の結果を PR のコメントにも載せるが、契約 C5・R708 は loop-log.md と最後の報告だけ。
  - D1（LOW）: D15 のテストが T002 と T014 で重なる。
  - C1（LOW）: FR-704・FR-709 の番号がタスクに無い（中身は T008 の C7、T003 の D6 で受け持つ）。
- 抜ける（基準を満たした）。LOW は繰り越し（直していないので、判定し直しは無し）。

## 2026-11-29 impl-loop: implement

- T001〜T018 を終えた。手での確認の残り: T019（次の spec-loop で In progress）、T020（次の impl-loop で In review）。
- 作ったもの: `.claude/skills/spec-loop/issue-status.mjs`（判定の `decideStatusChange`・`normalizeName`・`skipMessage` と、gh の読み書き）、
  `tests/unit/issue-status.test.js`（D1〜D15 と message、25 件。先に書いて、モジュールが無くて失敗することを確かめた）。
- 書き換え: spec-loop/SKILL.md（共通の決まり「Issue の Status の更新」、1 の 2、1 の 4、8 の 3）、impl-loop/SKILL.md（承認の範囲、共通の決まり、
  4 の 3、7 の 1、7 の 3）、CLAUDE.md。contracts の C5（PR のコメントにも）と「書き出すもの」（skipMessage）、R708 を実装に合わせた
  （analyze の LOW の I1 を片付けた）。
- V1 で見つけて直したこと: 無い番号で gh が 0 以外で終わり、`not-found` ではなく `error` になり、メッセージに選択肢の ID が入った。
  gh の標準出力の JSON を読むようにし、エラーの文から ID とコマンド行を落とした。
- V1 の結果: #13 → skipped/closed、#99999 → failed/not-found、#8 "Waiting" → skipped/no-option、引数の誤り → 終了コード 2。Status は変えていない。
- テスト: test:unit 214 passed、test:rules 63 passed、test:e2e 152 passed・2 skipped。

## 2026-11-29 impl-loop: converge（1 周目）

- converged。CRITICAL 0・HIGH 0・MEDIUM 0・LOW 0。tasks.md は変えていない。手での確認の残り: T019・T020。

## 2026-11-29 impl-loop: PR

- push して DRAFT の PR #16 を作った。
- Status: #8 In progress → In review（PR を作る前に GitHub が自動で In progress にしていた。書き込みの道筋を本物で確かめられた）

## 2026-11-29 impl-loop: レビュー 1 往復目（PR #16、b16686c へのレビュー）

- 指摘 2 件（Minor 2）。
  - impl-loop/SKILL.md:87（対応する）: 4 の 3 の Status の記録が、push のあとに `loop-log.md` に書かれ、指摘が無ければコミットされずに残る。
    → impl-loop の「記録」を「4 の 1 の push のあとは、6 の 3 のコミットに含めるときだけ書く」に改め、4 の 3 の結果は `loop-log.md` に書かず
    PR のコメントと報告に載せる、にした。spec の FR-707、data-model §5、契約 C5、R708、tasks の T010 を合わせた。
  - issue-status.mjs:175（対応しない）: 書く直前に読み直す。読むのと書くのは同じプロセスで続けて行い（1〜2 秒）、読み直しても同じ幅の時間が残る。
    GitHub に条件付きの更新は無い。
- 判定し直し: CHK006 — 満たす — data-model §5（spec-loop は準備のブロック、impl-loop は PR のコメント）。CHK014 — 満たす — R708 の追記、impl-loop の「記録」。印は [x] のまま。
- テスト: test:unit・test:rules を通した。

## 2026-11-29 impl-loop: レビュー 2 往復目（PR #16、678c005 へのレビュー）

- 前回「対応しない」とした issue-status.mjs:175 は、CodeRabbit が理由を認めた（解決はしていない）。
- 新しい指摘 2 件（Minor 2）。どちらも対応する。
  - spec.md:142: US2・US3 の受け入れのシナリオと SC-703 が、impl-loop でも `loop-log.md` に記録するとしていた → FR-707 に合わせて
    「spec-loop は loop-log.md、impl-loop は PR のコメント」にした。quickstart の V3 も合わせた。
  - tasks.md:65: レビューを待つ段で止まると、終わりの PR のコメントが作られず記録が残らない → impl-loop の 4 の 3 で、更新の直後に PR に
    結果を 1 つコメントする、にした（承認の範囲にも足した）。FR-707、data-model §5、契約 C5、R708、T010 を合わせた。PR #16 にも、#8 の結果をコメントした。
- 判定し直し: CHK006 — 満たす — data-model §5。CHK014 — 満たす — R708 の追記。CHK016 — 満たす — SC-703 と quickstart の対応の表。
  CHK019 — 満たす — 途中で止まっても PR のコメントに残る（R708）。印は [x] のまま。

## 2026-11-29 impl-loop: レビュー 3 往復目（PR #16、af83ced へのレビュー）

- 新しい指摘 2 件（Minor 2）。どちらも対応する。
  - impl-loop/SKILL.md:91: PR がすでにあったときの結果が無い → 「PR がすでにあったので変えなかった」を結果とし、7 の 1・7 の 3 に載せる。
    spec の US2 の AS3、契約 C3 を合わせた。
  - contracts/loop-skills.md:13: PR 番号で再開したとき、報告から Status の結果が抜ける → 再開では Status を変えず、PR のコメントの
    `Issue の Status:` の行を読んで報告に使う（impl-loop の入力の節）。契約 C3・spec の US2 の AS3 に足した。
- issue-status.mjs:175 は CodeRabbit が理由を認めたまま（対応しない）。
- 判定し直し: CHK002 — 満たす — FR-702、US2 の AS3（変えない条件と、そのときの報告）。CHK019 — 満たす — 契約 C3（PR 番号での再開）。印は [x] のまま。

## 2026-11-29 impl-loop: レビュー 4 往復目（PR #16、b3b2968 へのレビュー）

- 新しい指摘 2 件（Minor 2）。
  - impl-loop/SKILL.md:19（対応する）: 再開のとき `Issue の Status:` の行が複数あったらどれを使うか → PR を作ったときだけ書くので 1 つの PR に 1 つ、
    複数あれば最新を使う、と書き足した。
  - impl-loop/SKILL.md:90（対応しない）: PR がすでにあったときの「変えなかった」も、レビューを待つ前に保存する → その結果はこの実行の中だけの情報で、
    再開のときは PR を作ったときの本当の結果（PR のコメントの行）を使うのが正しい。
- 判定し直し: なし（手順書の文の足しだけで、spec・plan などは変えていない）。

## 2026-11-29 impl-loop: レビュー 5 往復目のあと（PR #16、7546b70 へのレビュー）

- 5 往復目で新しい指摘 1 件（Minor）: impl-loop/SKILL.md:20。終わりのコメントにも `Issue の Status:` で始まる行を書くと、再開のときに 4 の 3 の記録と見分けられない。
  上限に届いたので一度打ち切ったが、利用者が対応を決めた。
- 対応: 4 の 3 のコメントの頭を専用の印 `Issue の Status（4 の 3）:` にし、再開ではこの印のコメントだけを読む。7 の 1 などほかのコメントではこの印を使わず
  「Status の結果（4 の 3）: …」と書く。契約 C3・data-model §5 を合わせた。PR #16 の既存の 4 の 3 のコメントも新しい印に書き換えた。
- 判定し直し: CHK006 — 満たす — data-model §5。CHK019 — 満たす — 契約 C3。印は [x] のまま。
