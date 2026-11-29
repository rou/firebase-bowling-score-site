# Implementation Plan: spec-loop のカスタムのチェックリストを、エージェントの判定で承認できるようにする

**Branch**: `006-checklist-auto-approve` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-checklist-auto-approve/spec.md`

## Summary

Issue #9 に対応する。`.claude/skills/spec-loop/SKILL.md` の 5 の 2（checklist）と 7 の 2（analyze）を書き換え、カスタムの
チェックリストの項目を、エージェントが spec.md・plan.md と照らして判定し、満たす項目を利用者に聞かずに `[x]` にする
（満たさない項目は直してから。利用者の判断が要るものと直しても満たせないものは聞く）。判定と根拠は `loop-log.md` に全項目、
終わりの報告に要約と直した項目を載せ、チェックリストのファイルには「spec-loop の委任のもとでエージェントが判定した」と書く。
`speckit-checklist` の決まりとの関係は「spec-loop の起動を、判定での承認の委任（明示的な依頼）とみなす」と手順に書く（R501）。
speckit の各スキルと `/impl-loop` は変えない。`/impl-loop` が止まらないことは、両方の確かめの条件を読んで確かめた（R505）。
CLAUDE.md の進め方の説明と現在の状態を更新する。アプリのコード、データ、ルール、ビルド、テストは変えない。

## Technical Context

**Language/Version**: Markdown（Claude Code のスキルの手順書）。アプリは 001 と同じで変えない

**Primary Dependencies**: Claude Code のスキル（`spec-loop`）と、Spec Kit のスキル（`speckit-checklist`・`speckit-analyze`・`speckit-implement`、変えない）。新しい依存は入れない

**Storage**: ファイルだけ（`FEATURE_DIR/checklists/*.md` の印、`loop-log.md` の記録）。[data-model.md](./data-model.md)

**Testing**:
- 自動のテストは足さない（手順書は、エージェントが読んで従うもので、手元で振る舞いを実行して確かめられない）
- 手元: 書き換えた手順に、契約の条件（[contracts/spec-loop-checklist-approval.md](./contracts/spec-loop-checklist-approval.md) の C1〜C9）が
  書かれているかを読んで確かめ、`grep` で古い決まり（「自分の判断だけで `[x]` にしない」など）が残っていないかを見る。
  001〜005 のテスト（unit・rules・e2e）が通るか（[quickstart.md](./quickstart.md) の V0）
- 次の spec-loop: 承認の問いが出ないか、記録がそろうか、`/impl-loop` で止まらないか（V1〜V3）

**Target Platform**: Claude Code（CLI・デスクトップ・IDE の拡張）で動くエージェント

**Project Type**: 1 つの Web アプリ（001 と同じ）。今回は開発の手順（スキル）だけ

**Performance Goals**: なし（利用者の待ちの回数を 0 にする、SC-501）

**Constraints**: speckit の各スキルの中身は変えない（FR-511）。アプリに影響させない（FR-512）

**Scale/Scope**: `spec-loop/SKILL.md` の 3 か所（共通の決まり、5 の 2、7 の 2）と終わりの報告（8 の 3）、CLAUDE.md の 2 か所

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | 対象外 | 画面を変えない |
| II. 投球記録が唯一の正 | 対象外 | データを変えない |
| III. スコア計算は純粋関数・テストファースト | 合格 | `src/score/` を変えない。マージ前の品質ゲート（テストが通ること）は今までどおり |
| IV. オフラインに強く | 対象外 | アプリの振る舞いを変えない |
| V. シンプルさ | 合格 | 依存を足さない。手順の分岐（手での承認を選ぶ引数）も足さない（Clarifications） |
| VI. 無料枠で運用 | 合格 | Firebase の読み書きは増えない（R15 の見込みは変わらない）。有料の機能を使わない |
| VII. 安全性 | 合格 | ルールを変えないので Emulator のテストの追加は要らない |
| VIII. 日本語 UI とテーマ | 合格 | 画面は変えない。手順書と記録は日本語 |
| 開発ワークフロー | 合格 | specify → plan → tasks → implement の順は変えない。チェックリストは憲章の必須の段ではなく、その承認のしかたを変えるだけ |
| 品質ゲート（マージ前） | 合格 | `test:unit`・`test:rules`・`test:e2e` を通す（画面は変えないが、ゲートの条件として動かす）。オフラインの確かめは、入力に関わらないので対象外 |

違反は無い。Phase 1 のあとに見直しても同じ（設計で足したのは手順の文と記録の形だけ）。

## Project Structure

### Documentation (this feature)

```text
specs/006-checklist-auto-approve/
├── plan.md                       # この計画
├── research.md                   # R501〜R508
├── data-model.md                 # チェックリストの印と承認の記録の行、loop-log.md の判定の記録の形
├── quickstart.md                 # 手元（V0）と次の spec-loop（V1〜V3）での確かめ
├── contracts/
│   └── spec-loop-checklist-approval.md   # 手順の条件 C1〜C9
├── checklists/requirements.md    # 仕様の品質のチェックリスト
├── loop-log.md                   # spec-loop の記録
└── tasks.md                      # /speckit-tasks で作る
```

### Source Code (repository root)

```text
.claude/skills/spec-loop/SKILL.md   # 共通の決まり、5 の 2、7 の 2、8 の 3 を書き換える
CLAUDE.md                           # 進め方の spec-loop の説明と、現在の状態に 006 を足す
```

**Structure Decision**: アプリのソース（`src/`、`tests/`、`public/`）と、speckit の各スキル（`.claude/skills/speckit-*`）、
`/impl-loop`（`.claude/skills/impl-loop/`）には触らない（FR-511、R505）。
