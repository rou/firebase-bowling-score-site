# Quickstart: Issue の Status の更新を確かめる

**Feature**: [spec.md](./spec.md) | **Contracts**: [contracts/issue-status-script.md](./contracts/issue-status-script.md)・[contracts/loop-skills.md](./contracts/loop-skills.md)

## 成功の基準と確かめ方の対応

| 基準 | 確かめ方 |
|---|---|
| SC-701 | V2（手で。次の spec-loop） |
| SC-702 | V3（手で。次の impl-loop） |
| SC-703 | V0 の自動のテスト（判定の D1〜D15）と V1（本物のリポジトリで飛ばす場合）、V2・V3 の記録と報告 |
| SC-704 | V0 の grep |
| SC-705 | V2・V3 で、Status のための質問・通知・停止が 1 回も出ないことを見る（手で） |

## V0: 自動のテストとアプリへの影響（手元）

```bash
npm run test:unit      # tests/unit/issue-status.test.js（D1〜D15）を含めて通る
npm run test:rules && npm run test:e2e   # アプリへの影響が無い（FR-712）
# ID を書いていないか（SC-704）。何も出ないこと
grep -nE 'IS_kg|PVT_|PVTSSF_' .claude/skills/spec-loop/SKILL.md .claude/skills/impl-loop/SKILL.md .claude/skills/spec-loop/issue-status.mjs
# Projects の手順を書いていないか（C7）。何も出ないこと
grep -n 'gh project' .claude/skills/spec-loop/SKILL.md .claude/skills/impl-loop/SKILL.md
```

あわせて、手順書を読み、[contracts/loop-skills.md](./contracts/loop-skills.md) の C1〜C8 が書かれていることを確かめる。

## V1: スクリプトを本物のリポジトリで（書き込みの無い場合だけ）

```bash
node .claude/skills/spec-loop/issue-status.mjs 13 "In progress"   # 閉じた Issue: skipped / closed
node .claude/skills/spec-loop/issue-status.mjs 99999 "In progress" # 無い番号: failed / not-found
node .claude/skills/spec-loop/issue-status.mjs 8 "Waiting"         # 無い選択肢: skipped / no-option
node .claude/skills/spec-loop/issue-status.mjs abc "In progress"; echo $?   # 引数の誤り: 2
```

どれも Status を変えない。書き込みの確かめ（changed）は V2 で、実際のループの中で行う。

## V2: 次の spec-loop で In progress になる（SC-701・SC-703）

1. Status が Todo の Issue で `/spec-loop <番号>` を始める。
2. ブランチを切った直後に、その Issue の Status が In progress になる（Issue の画面で確かめる）。
3. `loop-log.md` の準備のブロックと最後の報告に `Status: #N Todo → In progress` が出る。

## V3: 次の impl-loop で In review になる（SC-702・SC-703）

1. V2 の機能で `/impl-loop` を回す。
2. DRAFT の PR を作った直後に、Issue の Status が In review になる（GitHub が先に In review にしていれば「すでにその値」と記録される）。
3. PR を作った直後に、PR に Status の結果のコメントが 1 つ付く。終わりの PR のコメントと最後の報告にも出る（`loop-log.md` には書かない）。
