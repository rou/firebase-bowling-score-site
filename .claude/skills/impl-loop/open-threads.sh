#!/usr/bin/env bash
# CodeRabbit の指摘のうち、まだ片付いていないものを JSON で出す（impl-loop で使う）。
#
#   open-threads.sh <PR 番号>
#
# 出すもの:
#   threads: CodeRabbit が始めたスレッドで、解決（resolve）されておらず、最後の発言が CodeRabbit のもの。
#            自分が返信して CodeRabbit が黙っているスレッドは「対応済み」として出さない。
#   latest_review: HEAD に付いた CodeRabbit のレビュー本文（Nitpick と「差分の外」の指摘はここにしか無い）。
set -euo pipefail

pr="${1:?PR 番号を渡してください}"
owner="$(gh repo view --json owner --jq .owner.login)"
name="$(gh repo view --json name --jq .name)"
head="$(gh pr view "$pr" --json headRefOid --jq .headRefOid)"

threads="$(gh api graphql --paginate -F owner="$owner" -F name="$name" -F pr="$pr" -f query='
query($owner: String!, $name: String!, $pr: Int!, $endCursor: String) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $pr) {
      reviewThreads(first: 50, after: $endCursor) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id
          isResolved
          isOutdated
          path
          line
          comments(first: 50) {
            nodes { databaseId author { login } body url createdAt }
          }
        }
      }
    }
  }
}' --jq '.data.repository.pullRequest.reviewThreads.nodes[]
  | select(.isResolved | not)
  | select(.comments.nodes[0].author.login == "coderabbitai")
  | select(.comments.nodes[-1].author.login == "coderabbitai")
  | {thread_id: .id, first_comment_id: .comments.nodes[0].databaseId, path, line, outdated: .isOutdated,
     url: .comments.nodes[0].url,
     comments: [.comments.nodes[] | {author: .author.login, body}]}' | jq -s .)"

# 全ページを 1 つの配列にまとめてから、HEAD への最後のレビューを選ぶ（ページごとに選ぶと古いものを拾う）。
latest_review="$(gh api "repos/$owner/$name/pulls/$pr/reviews" --paginate | jq -s --arg head "$head" '
  add // [] | map(select(.user.login == "coderabbitai[bot]" and .commit_id == $head)) | last
  | if . == null then null else {id, body} end')"

jq -n --arg head "$head" --argjson threads "$threads" --argjson latest_review "$latest_review" \
  '{head: $head, open_count: ($threads | length), threads: $threads, latest_review: $latest_review}'
