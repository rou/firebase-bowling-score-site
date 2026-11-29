# Implementation Plan: PR を作ったら、日本語のレビューが自動で付くようにする

**Branch**: `004-coderabbit-review` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-coderabbit-review/spec.md`

## Summary

Issue #2・#3 に対応する。リポジトリ直下に CodeRabbit の設定 `.coderabbit.yaml` を 1 つ足し、レビューの言語を日本語（`ja-JP`）にして、
どのブランチに向けた PR にも、下書きでも、頼まずにレビューが付くようにする（R301〜R305）。push のたびのレビューが途中で
一時停止しないようにする（R306）。アプリのコード、データ、ルール、ビルド、テストは変えない。確かめは、この機能の PR そのもので行う
（同じリポジトリの PR は PR の側の設定でレビューされる、R307）。

## Technical Context

**Language/Version**: YAML（CodeRabbit の設定 V2）。アプリは 001 と同じで変えない

**Primary Dependencies**: CodeRabbit の GitHub App（導入済み、外部のサービス）。新しい依存は入れない（実行時・開発用とも）

**Storage**: 変更なし（[data-model.md](./data-model.md)）

**Testing**:
- 自動のテストは足さない（設定は外部のサービスが読むもので、手元で振る舞いを確かめられない）
- 手元: YAML として読めるか、秘密の値が無いか、001〜003 のテスト（unit・rules・e2e）とビルドが通るか（[quickstart.md](./quickstart.md) の V0）
- PR: 自動でレビューが付くか、日本語か、push でレビューされるか、手で頼めるか（V1〜V4）。下書きと `main` 以外の PR は機会があれば（V5）

**Target Platform**: GitHub（github.com）の PR

**Project Type**: 1 つの Web アプリ（001 と同じ）。今回はリポジトリの運用の設定だけ

**Performance Goals**: なし（レビューにかかる時間は CodeRabbit 次第）

**Constraints**: 設定はリポジトリで管理する（FR-301）。秘密の値を書かない（FR-307）。アプリに影響させない（FR-308）

**Scale/Scope**: 設定ファイル 1 つ（6 項目）と、CLAUDE.md の現在の状態の更新

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | 対象外 | 画面を変えない |
| II. 投球記録が唯一の正 | 対象外 | データを変えない |
| III. スコア計算は純粋関数・テストファースト | 合格 | `src/score/` を変えない。マージ前の品質ゲート（テストが通ること）は今までどおり |
| IV. オフラインに強く | 対象外 | アプリの振る舞いを変えない |
| V. シンプルさ | 合格 | 依存を足さない。YAML の確かめも、手元にある Ruby で行い、パッケージを足さない |
| VI. 無料枠で運用 | 合格 | Firebase の読み書きは増えない（R15 の見込みは変わらない）。CodeRabbit は公開リポジトリで使っている既存の App で、有料の機能を前提にしない |
| VII. 安全性 | 合格 | 設定に秘密の値を書かない（FR-307）。ルールを変えないので Emulator のテストの追加は要らない |
| VIII. 日本語 UI とテーマ | 合格 | 画面は変えない。レビューの言葉もリポジトリの文書と同じ日本語にそろえる |
| 品質ゲート（マージ前） | 合格 | `test:unit`・`test:rules`・`test:e2e` を通す。360px・768px とライト・ダークの表示は、`test:e2e` の `w360`・`w768` のプロジェクトとテーマのテスト（`tests/e2e/a11y-theme.spec.js`）で確かめる。オフラインの確かめは、入力に関わらないので対象外（憲章の条件どおり） |

違反は無い。Phase 1 のあとに見直しても同じ（設計で足したのは設定の項目だけ）。

## Project Structure

### Documentation (this feature)

```text
specs/004-coderabbit-review/
├── plan.md                       # この計画
├── research.md                   # R301〜R310（設定の項目の決定と、文書で確かめたこと）
├── data-model.md                 # `.coderabbit.yaml` の項目と既定の比較
├── quickstart.md                 # 手元（V0）と PR（V1〜V5）での確かめ
├── contracts/
│   └── coderabbit-config.md      # ファイルの形と、振る舞いの条件 C1〜C8
├── checklists/requirements.md    # 仕様の品質のチェックリスト
└── tasks.md                      # /speckit-tasks で作る
```

### Source Code (repository root)

```text
.coderabbit.yaml   # 新しく作る（contracts/coderabbit-config.md の形）
CLAUDE.md          # 「現在の状態」に 004 を足す
```

**Structure Decision**: アプリのソース（`src/`、`tests/`、`public/`）には触らない。足すのはリポジトリ直下の設定ファイル 1 つで、
Vite のビルドと Firebase Hosting の出力（`dist`）には入らない（R310）。

## Complexity Tracking

憲章の違反が無いので、書くことは無い。
