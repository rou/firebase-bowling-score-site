#!/usr/bin/env bash
# CodeRabbit が PR の HEAD のコミットをレビューし終えるまで待つ（impl-loop で使う）。
#
#   wait-coderabbit.sh <PR 番号> [待つ上限の秒数（既定 1200）]
#
# CodeRabbit は、レビューのたびにコミットへ「CodeRabbit」という名前の check run を付ける
# （PR #1 で確かめた。指摘が無いときはレビューが付かず、check run だけが完了する）。
# その check run が completed になったら、結果を 1 行の JSON で出して 0 で終わる。
# 上限まで待っても終わらなければ、JSON を出して 2 で終わる。gh が失敗したら 1 で終わる。
set -euo pipefail

pr="${1:?PR 番号を渡してください}"
limit="${2:-1200}"
interval=30

repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
head="$(gh pr view "$pr" --json headRefOid --jq .headRefOid)"

started=$(date +%s)
while :; do
  run="$(gh api "repos/$repo/commits/$head/check-runs?check_name=CodeRabbit" \
    --jq '.check_runs | sort_by(.started_at) | last // empty | {status, conclusion, title: .output.title}' \
    2>/dev/null || true)"
  if [[ -n "$run" ]] && [[ "$(jq -r .status <<<"$run")" == "completed" ]]; then
    # HEAD に付いた CodeRabbit のレビュー（指摘が無ければ無い）
    review="$(gh api "repos/$repo/pulls/$pr/reviews" --paginate \
      --jq "[.[] | select(.user.login == \"coderabbitai[bot]\" and .commit_id == \"$head\")] | last // empty | {id, state, actionable: ((.body | capture(\"Actionable comments posted: (?<n>[0-9]+)\").n // \"0\") | tonumber)}" \
      2>/dev/null || true)"
    jq -cn --arg head "$head" --argjson run "$run" --argjson review "${review:-null}" \
      '{result: "done", head: $head, check: $run, review: $review}'
    exit 0
  fi
  if (( $(date +%s) - started >= limit )); then
    jq -cn --arg head "$head" --argjson run "${run:-null}" \
      '{result: "timeout", head: $head, check: $run}'
    exit 2
  fi
  sleep "$interval"
done
