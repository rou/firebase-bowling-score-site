# Data Model: PR を作ったら、日本語のレビューが自動で付くようにする

**Feature**: [spec.md](./spec.md) | **Date**: 2026-11-29

アプリのデータ（Firestore、localStorage）は変えない。001 の [data-model.md](../001-bowling-score-sharing/data-model.md) のまま。

この機能で増えるのは、リポジトリで管理する設定ファイル 1 つだけ。

## `.coderabbit.yaml`（リポジトリ直下）

CodeRabbit の設定（V2 の書き方）。書く項目はこれだけにし、ほかは CodeRabbit の既定に任せる。

| 項目 | 値 | 既定 | 決めた理由 |
|---|---|---|---|
| `language` | `ja-JP` | `en-US` | FR-302（R302） |
| `reviews.auto_review.enabled` | `true` | `true` | FR-303。既定と同じだが明示する（R303） |
| `reviews.auto_review.drafts` | `true` | `false` | FR-305（R304） |
| `reviews.auto_review.base_branches` | `[".*"]` | `[]`（既定のブランチだけ） | FR-303、どのブランチに向けた PR も対象（R305） |
| `reviews.auto_review.auto_incremental_review` | `true` | `true` | FR-304。既定と同じだが明示する（R306） |
| `reviews.auto_review.auto_pause_after_reviewed_commits` | `0` | `5` | FR-304。途中で止めない（R306） |

**制約**

- 1 行目はスキーマの指定のコメント（R301）。`version` は書かない。
- `inheritance` は書かない（R309）。
- 秘密の値（トークン、鍵、本番のプロジェクト ID）を書かない（FR-307）。
- 正しい形は [contracts/coderabbit-config.md](./contracts/coderabbit-config.md) にまとめる。
