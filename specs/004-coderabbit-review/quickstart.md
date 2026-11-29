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
ls dist | grep -c coderabbit   # 0 であること
```

期待: YAML が読めて、契約の形（contracts の「ファイルの形」）と同じ値が出る。grep は何も出ない。テストとビルドが通る。

`test:e2e` は、憲章の品質ゲート（幅 360px・768px、ライト・ダーク）を確かめるために動かす（plan.md の Constitution Check）。

## V1: 自動のレビューが付く（C1、SC-001）

1. ブランチを push し、`main` に向けて PR を作る。だれもレビューを頼まない。
2. 数分待って、PR に `coderabbitai` の要約とレビューが付くか見る。

```bash
gh pr view --json comments,reviews --jq '[.comments[], .reviews[]] | map(select(.author.login=="coderabbitai")) | length'
```

期待: 1 以上。この PR は新しい設定でレビューされる（R307）。

## V2: 日本語で出る（C5、SC-002）

- V1 の要約と、個々の指摘の本文が日本語か目で見る。英語のまま残る部分があれば、どこかを記録する（R302 の Note）。

## V3: push のたびにレビューされる（C2）

- V1 の PR にコミットを 1 つ足して push し、足した分のレビューが付くか見る。

## V4: 手で頼める（C6）

- PR に `@coderabbitai review` とコメントし、応答があるか見る。

## V5: 下書きと `main` 以外に向けた PR（C3、C4）

- 手間がかかるので、その後の PR で機会があるときに確かめてもよい。確かめていなければ、そう報告する。
- 試すなら: V1 のブランチから小さなブランチを切り、V1 のブランチに向けて下書きの PR を作る → レビューが付くか見る →
  確かめたら閉じてブランチを消す。

## うまくいかないとき

- レビューが付かない、または英語のまま: CodeRabbit の管理画面のリポジトリの設定が、ファイルより優先されている可能性がある（R309）。
  管理画面の設定を見るのは利用者の操作。PR のコメントに CodeRabbit が設定の読み込みの失敗を書いていないかも見る。
