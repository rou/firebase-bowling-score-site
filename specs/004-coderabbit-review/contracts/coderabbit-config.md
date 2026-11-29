# Contract: `.coderabbit.yaml`

**Feature**: [spec.md](../spec.md) | **Date**: 2026-11-29

リポジトリ直下の `.coderabbit.yaml` が満たす決まりと、それによって CodeRabbit がどう振る舞うか。項目ごとの理由は
[research.md](../research.md) と [data-model.md](../data-model.md)。

## ファイルの形

```yaml
# yaml-language-server: $schema=https://coderabbit.ai/integrations/schema.v2.json
language: ja-JP
reviews:
  auto_review:
    enabled: true
    drafts: true
    base_branches:
      - ".*"
    auto_incremental_review: true
    auto_pause_after_reviewed_commits: 0
```

- 各項目に、短い日本語のコメントで意図（どの FR・どの R か）を書いてよい。
- 上に挙げた以外の項目は書かない。足すときは spec と research.md を先に直す。

## 振る舞い（受け入れの条件）

| # | 条件 | 期待 | 対応 |
|---|---|---|---|
| C1 | `main` に向けた通常の PR を作る | 頼まなくてもレビュー（要約と指摘）が付く | FR-303、US1-1 |
| C2 | レビュー済みの PR に push する | 足した分がレビューされる。6 回目以降の push でも止まらない | FR-304、US1-2 |
| C3 | 下書きの PR を作る | 下書きのままでもレビューが付く | FR-305、US1-3 |
| C4 | `main` 以外のブランチに向けた PR を作る | レビューが付く | FR-303、US1-4 |
| C5 | レビューを読む | 要約と指摘の本文が日本語。決まった形の見出しや表の枠の文言、コード、ファイル名、識別子、引用は対象外（SC-002） | FR-302、US2 |
| C6 | `@coderabbitai review` と書く | 手でもレビューを頼める | FR-306 |
| C7 | ファイルを読む | 秘密の値が無い | FR-307 |
| C8 | `npm run build` と自動テスト（unit・rules・e2e） | 結果が変わらない。ビルドの出力にファイルが入らない | FR-308、SC-003 |

**どの設定が使われるか**（R307）: CodeRabbit の管理画面の「設定の読み込み元」が既定の Auto のときの決まり。Auto では、
同じリポジトリの信頼できる作者の PR は PR の側のファイル、フォークからの PR と、同じリポジトリでも作者を信頼できると
確かめられない PR は、PR の base commit のファイルを使う（base commit に設定が無ければ、日本語や自動のレビューの設定は効かない）。C1〜C6 は、この機能の PR とその後の PR で確かめる。
読み込み元が Default branch や Custom に変えられていると、ふつうはそこで指定したブランチの最新のコミットのファイルを使う。
ただし Default branch でも、信頼できる作者の PR が設定ファイルを変えていて、その変更を使う許可（既定で有効）がオンなら、
PR の側のファイルを使う（マージ前の設定の変更が、その PR のレビューに効く）。
そのブランチに日本語の設定が入っていないと、`language: ja-JP` などが効かない。このリポジトリは Auto のままにする前提とする。
