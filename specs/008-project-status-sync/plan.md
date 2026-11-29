# Implementation Plan: loop 系のスキルで、Issue の Status を節目ごとに更新する

**Branch**: `008-project-status-sync` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-project-status-sync/spec.md`

## Summary

Issue #8 に対応する。`/spec-loop` はブランチを切ったあとに、渡した Issue の Status を In progress にする。`/impl-loop` は DRAFT の PR を
作った直後に、`Closes #N` の Issue を In review にする。変えるのは Issue そのものの Status（public preview の Issue statuses）で、
GitHub Projects は使わない（R701）。

読み書きと判定は、2 つのスキルで共有する 1 本のスクリプト `.claude/skills/spec-loop/issue-status.mjs` にまとめる（R706）。
- 判定は純粋関数 `decideStatusChange` で、Vitest の unit で確かめる。
- 読み書きは `gh api graphql`（`planningStatuses`・`Issue.status`・`viewerCanSetStatus`・`setIssueStatus`）で行う（R702）。
- ID は毎回、名前から引く（R703）。
- 前に進むときだけ変え、閉じた Issue の選択肢は付けない（R704）。
- 変えられないときは、理由と（権限なら）足す手順を 1 行の JSON で返し、ループは止めない（R705）。

2 つのスキルの手順書に、呼ぶ所・記録・報告・承認の範囲を足す（R708・R709）。CLAUDE.md の現在の状態に 008 を足す。
アプリのコード、データ、ルール、ビルド、画面のテストは変えない。

## Technical Context

**Language/Version**: Markdown（スキルの手順書）と JavaScript（Node の ES Modules。`issue-status.mjs`）。アプリは変えない

**Primary Dependencies**: `gh`（すでに使っている。GraphQL を `gh api graphql` で呼ぶ）と Node の標準（`node:child_process`）。
新しい依存は入れない（`package.json` は変えない）

**Storage**: なし（GitHub の Issue の Status を読み書きするだけ。記録は `loop-log.md` の行）。[data-model.md](./data-model.md)

**Testing**:
- 自動: `tests/unit/issue-status.test.js`（Vitest の unit。`npm run test:unit` に入る）で、`decideStatusChange` の分かれ道を
  確かめる。[contracts/issue-status-script.md](./contracts/issue-status-script.md) の表の全行について、許可と拒否の両方を書く。
  テストを先に書き、失敗を確かめてから作る
- 手元: スクリプトを、読み取りだけで済む場合（すでにその値・閉じた Issue）で、本物のリポジトリに対して動かす（[quickstart.md](./quickstart.md) の V1）
- 次のループ: spec-loop と impl-loop を回して、Status が変わるか、記録と報告に出るか（V2・V3）

**Target Platform**: Claude Code で動くエージェントと、開発者の手元（macOS。Node 20 以上、gh 2.96 以上）

**Project Type**: 1 つの Web アプリ（001 と同じ）。今回は開発の手順（スキル）とその道具だけ

**Performance Goals**: 節目ごとに GitHub への問い合わせは、読む 1 回と書く 0〜1 回

**Constraints**: ループを止めない（FR-706）。ID を書かない（FR-705）。閉じた Issue の選択肢を付けない（FR-709）

**Scale/Scope**: `spec-loop/SKILL.md`（共通の決まり、1 の準備、8 の報告）、`impl-loop/SKILL.md`（承認の範囲、4 の PR、7 の報告）、
新しいスクリプト 1 本とテスト 1 本、CLAUDE.md の現在の状態

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | 対象外 | 画面を変えない |
| II. 投球記録が唯一の正 | 対象外 | データを変えない |
| III. スコア計算は純粋関数・テストファースト | 合格 | `src/score/` を変えない。新しい判定も純粋関数にし、テストを先に書く |
| IV. オフラインに強く | 対象外 | アプリの振る舞いを変えない。スクリプトは通信できなければ `failed` を返すだけ |
| V. シンプルさ | 合格 | 実行時の依存を足さない。開発の道具の依存も足さない（`gh` と Node の標準だけ） |
| VI. 無料枠で運用 | 合格 | Firebase の読み書きは増えない（R15 の見込みは変わらない）。GitHub の有料の機能は使わない（Issue statuses は preview で無料） |
| VII. 安全性 | 合格 | ルールを変えないので Emulator のテストの追加は要らない。Status を変えるのは、起動を承認とみなした Issue だけ（R709） |
| VIII. 日本語 UI とテーマ | 合格 | 画面は変えない。手順書・記録・スクリプトの理由の文は日本語 |
| 開発ワークフロー | 合格 | specify → plan → tasks → implement の順は変えない |
| 品質ゲート（マージ前） | 合格 | `test:unit`（新しいテストを含む）・`test:rules`・`test:e2e` を通す |

違反は無い。Phase 1 のあとに見直しても同じ（設計で足したのは、スクリプト 1 本、テスト 1 本、手順の文、記録の形だけ）。

## Project Structure

### Documentation (this feature)

```text
specs/008-project-status-sync/
├── plan.md                         # この計画
├── research.md                     # R701〜R709
├── data-model.md                   # Status の選択肢、スクリプトの入出力、記録の行の形
├── quickstart.md                   # 手元（V0・V1）と次のループ（V2・V3）での確かめ
├── contracts/
│   ├── issue-status-script.md      # スクリプトの引数・出力・判定の表
│   └── loop-skills.md              # 2 つのスキルの手順の条件 C1〜C8
├── checklists/requirements.md      # 仕様の品質のチェックリスト
├── loop-log.md                     # spec-loop の記録
└── tasks.md                        # /speckit-tasks で作る
```

### Source Code (repository root)

```text
.claude/skills/spec-loop/issue-status.mjs   # 新しい。判定（純粋関数）と gh の読み書き
.claude/skills/spec-loop/SKILL.md           # 共通の決まり（Status の更新の決まり）、1 の準備（In progress）、8 の報告
.claude/skills/impl-loop/SKILL.md           # 承認の範囲、4 の PR（In review）、7 の報告
tests/unit/issue-status.test.js             # 新しい。decideStatusChange の表の全行
CLAUDE.md                                   # 現在の状態に 008 を足す。spec-loop・impl-loop の説明に Status の更新を 1 行
```

**Structure Decision**: アプリのソース（`src/`、`public/`、`index.html`）、ルール、ビルドの設定、speckit の各スキルには触らない（FR-712）。
スクリプトを `scripts/`（公開するアプリのビルドの道具）に置かないのは R706 のとおり。

## Complexity Tracking

違反は無いので記入しない。
