# Contract: 2 つのスキルの手順の条件

**Feature**: [../spec.md](../spec.md) | **Research**: R706〜R709

手順書（`.claude/skills/spec-loop/SKILL.md`・`.claude/skills/impl-loop/SKILL.md`）は、次をすべて満たす。

| # | 条件 | 対応する要件 |
|---|---|---|
| C1 | spec-loop の 1 の 4（ブランチを切って `loop-log.md` を作ったあと、specify の前）で、渡した各 Issue について `issue-status.mjs <N> "In progress"` を動かす。1 つが失敗しても、ほかも動かす | FR-701 |
| C2 | spec-loop の再開（1 の 2）では動かさない | FR-701 |
| C3 | impl-loop の 4 で、PR を新しく作ったときだけ、`Closes #N` の Issue について `issue-status.mjs <N> "In review"` を動かす。PR がすでにあった・番号が拾えないときは動かさない（どちらも、動かさなかった理由を結果として報告に載せる）。PR 番号を渡して再開したときも動かさず、報告には PR のコメントのうち `Issue の Status（4 の 3）:` で始まるもの（4 の 3 の記録の印。ほかのコメントでは使わない）を使う | FR-702・FR-703 |
| C4 | 結果の JSON をそのまま判断に使い、`result` が何でもループを続ける。Status のために質問も通知も足さない | FR-706・FR-710 |
| C5 | 結果を [data-model.md](../data-model.md) の 5 の形で、記録（spec-loop は準備の段の `loop-log.md` のブロック。impl-loop は push のあとなので `loop-log.md` には書かず、更新の直後に PR に 1 つコメントする）に書き、最後の報告（spec-loop の 8 の 3、impl-loop の 7 の 3 と、impl-loop の 7 の 1 の PR のコメント）にも出す。`hint` があれば添える | FR-707・FR-708 |
| C6 | 打ち切り・失敗で終わるときも Status を戻さない。報告に、そのときの Status を書く | FR-713 |
| C7 | 手順書に ID を書かない。Done を付ける手順を書かない。GitHub Projects を扱う手順を書かない | FR-704・FR-705・FR-709 |
| C8 | 承認の範囲: impl-loop の「承認の範囲」に「対象の Issue の Status を In review にすること」を足す。spec-loop の共通の決まりに、起動を「渡した Issue の Status を In progress にすること」の承認とみなすと書く | FR-714・R709 |
