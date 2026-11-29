#!/usr/bin/env bash
# CodeRabbit が PR の HEAD のコミットをレビューし終えるまで待つ（impl-loop で使う）。
#
#   wait-coderabbit.sh <PR 番号> [待つ上限の秒数（既定 1200）] [この時刻より後に始まった run だけを見る]
#
# 3 つ目の引数（ISO 8601 の UTC、例 2026-11-29T03:00:00Z）は、`@coderabbitai review` で頼み直したときに渡す。
# 渡すと、それより前に始まった（頼み直す前の）check run を無視し、新しい run が終わるまで待つ。
#
# CodeRabbit は、レビューのたびにコミットへ「CodeRabbit」という名前の check run を付ける
# （PR #1 で確かめた。指摘が無いときはレビューが付かず、check run だけが完了する）。
# 終わり方（どれも 1 行の JSON を出す）:
#   0: check run が completed で conclusion が success（レビューを終えた）。result は done。
#   3: check run が completed だが success 以外（rate-limited・skipped・失敗など）。result は not_reviewed。
#   2: 上限まで待っても終わらない。result は timeout。
#   1: gh の失敗が連続 3 回続いた（エラーは標準エラー出力に残す）。
set -euo pipefail

pr="${1:?PR 番号を渡してください}"
limit="${2:-1200}"
since="${3:-}"
interval=30
max_failures=3

repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
head="$(gh pr view "$pr" --json headRefOid --jq .headRefOid)"

# gh api を、一時的な失敗なら数回やり直して呼ぶ。やり直しても駄目なら exit 1。
api() {
  local out err failures=0
  err="$(mktemp)"
  while :; do
    if out="$(gh api "$@" 2>"$err")"; then
      rm -f "$err"
      printf '%s' "$out"
      return 0
    fi
    failures=$((failures + 1))
    if (( failures >= max_failures )); then
      echo "gh api $* が $failures 回続けて失敗しました:" >&2
      cat "$err" >&2
      rm -f "$err"
      exit 1
    fi
    sleep 5
  done
}

started=$(date +%s)
while :; do
  run="$(api "repos/$repo/commits/$head/check-runs?check_name=CodeRabbit" \
    | jq -c --arg since "$since" '.check_runs | map(select($since == "" or .started_at > $since))
        | sort_by(.started_at) | last // empty | {status, conclusion, title: .output.title, started_at}')"
  if [[ -n "$run" ]] && [[ "$(jq -r .status <<<"$run")" == "completed" ]]; then
    if [[ "$(jq -r .conclusion <<<"$run")" != "success" ]]; then
      jq -cn --arg head "$head" --argjson run "$run" '{result: "not_reviewed", head: $head, check: $run}'
      exit 3
    fi
    # HEAD に付いた CodeRabbit のレビュー（指摘が無ければ null）。全ページを 1 つにまとめてから選ぶ。
    review="$(api "repos/$repo/pulls/$pr/reviews" --paginate | jq -s --arg head "$head" '
      add // [] | map(select(.user.login == "coderabbitai[bot]" and .commit_id == $head)) | last
      | if . == null then null
        else {id, state, actionable: ((.body | capture("Actionable comments posted: (?<n>[0-9]+)").n // "0") | tonumber)}
        end')"
    jq -cn --arg head "$head" --argjson run "$run" --argjson review "$review" \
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
