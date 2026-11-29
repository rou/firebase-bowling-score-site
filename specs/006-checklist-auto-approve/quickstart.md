# Quickstart: spec-loop のチェックリストの承認を確かめる

**Feature**: [spec.md](./spec.md) | **Contract**: [contracts/spec-loop-checklist-approval.md](./contracts/spec-loop-checklist-approval.md)

## V0: 手順書とアプリへの影響（手元）

```bash
# 古い決まりが残っていないか（C1）。何も出ないこと
grep -nE '承認する項目を選んでもらう|自分の判断だけで `\[x\]` にしない|利用者が承認した項目だけ' .claude/skills/spec-loop/SKILL.md
# 新しい決まりがあるか（C6・C8）。それぞれ 1 件以上出ること
grep -nE '委任|\*\*承認\*\*' .claude/skills/spec-loop/SKILL.md
# speckit の各スキルと impl-loop を変えていないか（C9）。何も出ないこと
git diff --name-only main -- .claude/skills/speckit-* .claude/skills/impl-loop
# アプリへの影響が無いか（FR-512、SC-505）
npm run test:unit && npm run test:rules && npm run test:e2e
```

あわせて、書き換えた 5 の 2・7 の 2・8 の 3 を読み、契約の C1〜C9 がそれぞれ書かれていることを確かめる。

## V1: 次の spec-loop で承認の問いが出ない（C1〜C6、SC-501・SC-503）

1. 次の Issue で `/spec-loop <番号>` を回す。
2. checklist の段で、承認のための問いが出ない（テーマなどの `speckit-checklist` の質問は出てよい）。
3. 終わったあと、`loop-log.md` の checklist の記録に全項目の判定と根拠がある。チェックリストのファイルの冒頭に承認の行がある。
   終わりの報告に、件数と直した項目と記録の場所がある。

## V2: 未チェックが 0 件（C9、SC-502）

確かめる機能のディレクトリに置き換えて動かす（例は 006。山括弧のまま動かすと、シェルがリダイレクトとして読む）:

```bash
FEATURE_DIR=specs/006-checklist-auto-approve
grep -c '^\s*- \[ \]' "$FEATURE_DIR"/checklists/*.md   # すべて 0
```

## V3: `/impl-loop` で止まらない（SC-504）

V1 の機能で `/impl-loop` を起動し、1 の 3 と `speckit-implement` のチェックリストの確かめで、未チェックの項目を理由に問いが出ないこと。
