# Quickstart: 自動の日本語のレビューを確かめる

**Feature**: [spec.md](./spec.md) | **Contract**: [contracts/coderabbit-config.md](./contracts/coderabbit-config.md)

## 前提

- `gh` で GitHub にログインしている。CodeRabbit の GitHub App がこのリポジトリに入っている（R310）。
- `.coderabbit.yaml` を入れたブランチ（`004-coderabbit-review`）がある。

## V0: ファイルとアプリへの影響（手元）

```bash
# 形が正しい YAML か（Node の依存を増やさない。macOS の標準の Ruby で読む）
ruby -ryaml -e 'p YAML.load_file(".coderabbit.yaml")'
# 秘密の値らしき文字列が無いか（C7）
grep -nEi 'token|secret|key|apiKey|project' .coderabbit.yaml
# アプリへの影響が無いか（C8、SC-003）
npm run test:unit && npm run test:rules && npm run test:e2e && npm run build
find dist -name '*coderabbit*' | wc -l   # 0 であること（`ls` は隠しファイルを出さないので `find` で見る）
```

期待: YAML が読めて、契約の形（contracts の「ファイルの形」）と同じ値が出る。grep は何も出ない。テストとビルドが通る。

`test:e2e` は、憲章の品質ゲート（幅 360px・768px、ライト・ダーク）を確かめるために動かす（plan.md の Constitution Check）。

## V1: 自動のレビューが付く（C1、SC-001）

1. ブランチを push し、`main` に向けて PR を作る。だれもレビューを頼まない。
2. 数分待って、PR の最新のコミットに対する `coderabbitai` のレビューが終わったかを見る。コメントの件数は、処理中の表示
   （「レビュー中」など）も数えてしまうので使わない。レビューの記録は終わったときにだけでき、どのコミットを見たかが残る。

```bash
head=$(gh pr view --json headRefOid --jq .headRefOid)
# (a) 最新のコミットに対するレビューの記録。一覧は 30 件ごとのページに分かれるので、--paginate で全ページを見る
#     （--slurp は --jq と一緒に使えないので、ページごとに .[] で取り出して数える）
gh api --paginate "repos/{owner}/{repo}/pulls/$(gh pr view --json number --jq .number)/reviews" \
  --jq ".[] | select(.user.login==\"coderabbitai[bot]\" and .commit_id==\"$head\") | .id" | wc -l
# (b) 要約のコメントが、最新のコミットまで見たと示しているか（「up to」のあとに短い形のハッシュが出る）
gh pr view --json comments --jq '.comments[] | select(.author.login=="coderabbitai") | .body' \
  | grep -c "up to.*${head:0:5}"
```

期待: (a) が 1 以上、または (b) が 1 以上。指摘が無いとき、CodeRabbit はレビューの記録を作らず、要約のコメントだけで
終わりを知らせることがある。そのため (a) が 0 なら (b) を見る。どちらも 0 なら、まだ終わっていない（処理中の表示だけ）。
この PR は新しい設定でレビューされる（R307）。

## V2: 日本語で出る（C5、SC-002）

- V1 の要約と、個々の指摘の本文が日本語か目で見る。英語のまま残る部分があれば、どこかを記録する（R302 の Note）。

## V3: push のたびにレビューされる（C2）

- V1 の PR にコミットを 1 つ足して push する。V1 の 2 と同じ確かめを、push した新しいコミットについて行い、1 以上になるか見る。
- 6 回目以降の push でも止まらないこと（`auto_pause_after_reviewed_commits: 0`）は、レビュー済みのコミットが 6 つを
  超えるまで push を重ねないと確かめられない。PR のレビューへの対応で push が重なれば、そこで確かめる。重ならなければ、
  未確認として報告する。

## V4: 手で頼める（C6）

- PR に `@coderabbitai review` とコメントする。応答のコメントがあるだけでは足りない（エラーや「実行できない」の知らせ、
  受け付けただけの返事もありうる）。応答の中身を読み、レビューが実際に行われたこと（新しいレビューの記録か、
  「レビュー済みで、新しい変更は無い」という結果）を確かめる。

## V5: 下書きと `main` 以外に向けた PR（C3、C4）

- 手間がかかるので、その後の PR で機会があるときに確かめてもよい。確かめていなければ、そう報告する。
- 試すなら: V1 のブランチから小さなブランチを切り、試しの変更（たとえば文書の 1 行）をコミットして push する
  （差分が無いと PR を作れない）→ V1 のブランチに向けて下書きの PR を作る → V1 の 2 と同じ確かめでレビューが付くか見る →
  確かめたら PR を閉じてブランチを消す。

## うまくいかないとき

- レビューが付かない、または英語のまま: CodeRabbit の管理画面のリポジトリの設定が、ファイルより優先されている可能性がある（R309）。
  管理画面の設定を見るのは利用者の操作。PR のコメントに CodeRabbit が設定の読み込みの失敗を書いていないかも見る。
