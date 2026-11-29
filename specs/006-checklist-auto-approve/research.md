# Research: spec-loop のカスタムのチェックリストを、エージェントの判定で承認できるようにする

## R501: `speckit-checklist` の決まりとの関係

- **Decision**: spec-loop の 5 の 2 に、「利用者が `/spec-loop` を起動したことを、`speckit-checklist` の
  “An agent may assist with evaluating items only when explicitly asked by the reviewer.” にいう、レビューする人
  （利用者）からの明示的な依頼とみなす。さらに、判定で満たした項目を `[x]` にすることまで任されたとみなす」と書く。
  委任の範囲は、spec-loop の中だけ、利用者の判断が要るもの（憲章・範囲・依存・有料の機能）と直しても満たせない項目を除く、
  利用者が外した `[x]` は戻さない（FR-508、FR-509）。
- **Rationale**: `speckit-checklist` そのものは「生成した項目を `[x]` にしてはならない」（生成の段の決まり）と
  「`[x]` はレビューする人の判断」を定める。spec-loop は生成のあと、レビューする人の代わりに判定する別の段なので、
  生成の決まりには反しない。レビューする人の判断を任されたことを、手順と記録（R502）で明示する。
  005 で利用者が同じやり方を一度許したこと（`specs/005-auth-config-error/loop-log.md` の checklist の記録）、
  Issue #9 で利用者がこの形を求めたことが根拠。
- **Alternatives considered**: `speckit-checklist` を書き換えて、エージェントの `[x]` を許す → speckit の各スキルを
  変えない決まり（FR-511、spec-loop の「中身を写したり省いたりしない」）に反するので採らない。
  起動時に手での承認を選べる引数 → 利用者が要らないと決めた（Clarifications）。

## R502: チェックリストのファイルに委任を書く場所

- **Decision**: `speckit-checklist` が書く冒頭の説明（`**Review Ownership**` などの行）のすぐあとに、1 行
  `**承認**: spec-loop の委任のもと、エージェントが spec.md・plan.md と照らして判定し、満たす項目を [x] にした（判定と根拠は loop-log.md の「<日付> checklist」）。`
  を足す。項目の行の文と、元の説明の行は変えない（data-model.md）。
- **Rationale**: ファイルだけを読む人にも、`[x]` がだれの判断か分かる（FR-506、US2 のシナリオ 3）。
  元の文を残すので、`speckit-checklist` の形との差は 1 行だけになる。
- **Alternatives considered**: 項目ごとに「（エージェント）」と書き足す → 行が長くなり、`speckit-implement` の数え方
  には影響しないが、利用者が `[x]` を付け直したときの区別があいまいになる。Notes の節に書く → 冒頭より見落としやすい。

## R503: 判定のしかたと根拠の書き方

- **Decision**: 項目ごとに、spec.md・plan.md（と、関わるなら data-model.md・contracts/・research.md）のどこが基準を
  満たすかを、節の名前か FR・SC・R の番号で示す。満たさないときは、直した所（ファイルと節）を書いたうえで、
  直したあとの内容で判定し直し、直した所が根拠や対象に入る、すでに判定した項目も判定し直す。判定は「満たす」「直して満たした」「利用者に聞いた」の 3 つ（data-model.md）。
- **Rationale**: 005 の checklist の段で使ったやり方と同じ。根拠が番号や節で示されれば、利用者があとから同じ所を開いて
  確かめられる（FR-504、SC-503）。
- **Alternatives considered**: 根拠を文で長く書く → 記録が長くなり読まれにくい。

## R504: 利用者が外した `[x]` の見分け方（FR-509）

- **Decision**: `loop-log.md` の記録で `[x]` にしたはずの項目が、ファイルで `[ ]` になっていれば、利用者が外したと
  みなす。その項目はエージェントの判定だけで `[x]` に戻さず、利用者に聞く（通知する）。
- **Rationale**: spec-loop の中で `[x]` を `[ ]` に戻すのは、エージェントが判定し直して満たさないと分かったとき（R506）
  だけで、そのときは記録に書く。記録に無い戻りは利用者の操作と分かる。
- **Alternatives considered**: git の差分で見る → コミット前は差分が無く、見分けられない。

## R505: `/impl-loop` が止まらないことの確かめ（Issue の「やること」の 3）

- **Decision**: `/impl-loop` は変えない。止まる所は 2 つあり、どちらも未チェックの項目が 0 件なら止まらない:
  (a) `/impl-loop` の 1 の 3「`FEATURE_DIR/checklists/` に未チェックの項目があれば、一覧を見せて、進めるかを聞く」、
  (b) `speckit-implement` の 2「If any checklist has unchecked items: STOP and ask」（全部チェック済みなら表を出して進む）。
  spec-loop が完了として終わる条件に「`checklists/` のすべてのファイルで未チェックの項目が 0 件」（今の 7 の 2 にある）を
  残せば、両方を満たす（FR-510）。`requirements.md` は `speckit-specify`・`speckit-clarify` が全項目を確かめて `[x]` にする。
- **Rationale**: 両方のスキルの文を読んで確かめた。(a) は spec-loop を通さずに作った機能のために残す（Assumptions）。
- **Alternatives considered**: `/impl-loop` の 1 の 3 を消す → spec-loop を使わない場合の守りが無くなる。

## R506: analyze の段での判定し直し（FR-507）

- **Decision**: analyze の 1 周ごとに、指摘を直し終えたら、次の周の analyze と抜ける条件の判定より前に、直した所（ファイルと節）を、各項目の根拠と照らす。根拠の所を変えた項目と、
  変えた所が項目の対象に入る項目を判定し直す。満たさなくなったら `[ ]` にして直し、満たしたら `[x]` に戻す。
  判定し直した項目と結果を、その周の analyze の記録に書く。tasks.md だけを直した周は、判定し直さなくてよい
  （カスタムのチェックリストは要件の質、つまり spec.md・plan.md を見るため）。
  満たさなくなった項目を直すのに利用者の判断が要るときは、5 の 2 の 4 と同じく聞く（聞かずに `[x]` に戻さない）。
  7 の 2 でチェックリストの項目のために spec.md・plan.md などを直したときも、同じく判定し直し、analyze をもう 1 周する。
- **Rationale**: 全項目を毎周やり直すと手間が大きく、変えていない所の判定は変わらない。
- **Alternatives considered**: 毎周、全項目を判定し直す → 結果は同じで、記録が長くなる。

## R507: 終わりの報告の形（FR-505、Clarifications）

- **Decision**: 8 の 3 の報告に「チェックリスト: <ファイル名> <承認した件数>/<全件数>。直して満たした項目:
  CHK### — 根拠 — 直した所（無ければ「無し」）。利用者に聞いた項目（あれば）。全項目は `loop-log.md` の「<日付> checklist」」を載せる。
- **Rationale**: 利用者が決めた形。全項目は記録にあるので、報告は短く保つ。

## R508: 共通の決まりと CLAUDE.md の書き方

- **Decision**: spec-loop の共通の決まりの「質問は毎回利用者に聞く」は残し、「チェックリストの承認は質問に当たらない
  （5 の 2 で、エージェントが判定する）」と 1 文足す。`speckit-checklist` が出すテーマなどの質問は、これまでどおり聞く。
  CLAUDE.md の進め方の `/spec-loop` の説明に「カスタムのチェックリストは、エージェントが照合して `[x]` にする
  （判定は loop-log.md）」を足し、現在の状態に 006 を足す。
- **Rationale**: 「質問は自分で決めない」と「承認は自分で付ける」が矛盾して読めないようにする。
