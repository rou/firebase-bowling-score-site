# Research: PR を作ったら、日本語のレビューが自動で付くようにする

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-11-29

CodeRabbit の公式の文書（設定の項目の一覧、設定ファイルの説明、どのブランチの設定を使うか、いつレビューするか）と、
設定の JSON スキーマ（`schema.v2.json`）を 2026-11-29 に読んで決めた。番号は 002 の R1xx、003 の R2xx に続けて R3xx とする。

## R301: 設定はリポジトリ直下の `.coderabbit.yaml` に書く

- **Decision**: リポジトリ直下に `.coderabbit.yaml` を置き、CodeRabbit の振る舞いをそこで決める（FR-301）。1 行目に
  エディターで補完と検証が効くスキーマの指定（`# yaml-language-server: $schema=https://coderabbit.ai/integrations/schema.v2.json`）を書く。
  `version` の項目は書かない（V2 の書き方。公開されている V2 のスキーマに `version` が無く、書くとエディターが警告を出す）。
- **Rationale**: Issue #2・#3 の指定どおり。リポジトリを見れば振る舞いがわかり、変更も PR でレビューできる。
  V3（`version: 3`）は GitHub Cloud 限定のオプトインで、項目名も変わる。今の目的には V2 で足りる。
- **Alternatives considered**: CodeRabbit の管理画面で設定する → リポジトリから見えず、FR-301 に反する。V3 で書く → 利点が無く、
  文書やスキーマの扱いが V2 より新しくて不確か。

## R302: 言語は `language: ja-JP`

- **Decision**: 最上位の `language` を `ja-JP` にする（FR-302）。
- **Rationale**: `language` は `reviews` の下ではなく最上位の項目で、既定は `en-US`。スキーマの選択肢に `ja-JP` と `ja` があり、
  どちらも Japanese。Issue #2 の指定に合わせて `ja-JP` を使う。
- **Alternatives considered**: `ja` → 同じ意味だが、Issue の指定と違う。
- **Note**: 日本語でどこまで書かれるか（たとえば決まった形の見出しが英語のまま残るか）は文書に書いていない。実際の PR で確かめる
  （[quickstart.md](./quickstart.md) の V2）。

## R303: 自動のレビューを明示して有効にする

- **Decision**: `reviews.auto_review.enabled: true` を書く（FR-303）。
- **Rationale**: 既定でも `true` だが、管理画面などで変えられていても、リポジトリの設定を見れば有効だとわかるように明示する。
  PR #1 で手で頼む必要があったのは、管理画面の設定か、既定のブランチ以外の何かが理由と考えられる（原因は確かめていない。
  明示すれば、どちらでも有効になる見込み。R307 の確かめで判断する）。
- **Alternatives considered**: 書かずに既定に任せる → 今の振る舞い（手で頼む）が変わる保証が無い。

## R304: 下書きの PR も対象にする（`drafts: true`）

- **Decision**: `reviews.auto_review.drafts: true`（FR-305、Clarifications の 1 問目）。
- **Rationale**: 既定は `false` で、下書きは飛ばされる。利用者が下書きもレビューすると決めた。

## R305: どのブランチに向けた PR も対象にする（`base_branches: [".*"]`）

- **Decision**: `reviews.auto_review.base_branches` を `[".*"]` にする（FR-303、Clarifications の 2 問目）。
- **Rationale**: 既定の `[]` では、既定のブランチ（`main`）に向けた PR だけが対象。この項目は「既定のブランチに加えて」対象にする
  ブランチの一覧で、正規表現で書く（前後を固定しない部分一致）。`.*` ならすべてのブランチに一致する。
- **Alternatives considered**: ブランチ名を並べる → 機能のブランチの名前は毎回変わるので保てない。

## R306: push のたびのレビューを止めない（`auto_incremental_review: true`、`auto_pause_after_reviewed_commits: 0`）

- **Decision**: `reviews.auto_review.auto_incremental_review: true` を明示し、`reviews.auto_review.auto_pause_after_reviewed_commits: 0`
  にする（FR-304）。
- **Rationale**: `auto_incremental_review`（既定 `true`）は、レビュー済みの PR に push したとき、足した分をレビューするかどうか。
  `auto_pause_after_reviewed_commits`（既定 `5`）は、それだけの数のコミットをレビューしたら自動のレビューを一時停止する。既定のままでは、
  コミットの多い PR で途中から push がレビューされなくなり、FR-304 を満たさない。`0` で一時停止しない。
- **Alternatives considered**: 既定の `5` のまま → 6 回目以降の push がレビューされず、`@coderabbitai resume` を手で打つ必要がある
  （Issue #3 の「手で頼まなくても」に反する）。レビューの量が多すぎると感じたら、あとで数を戻す。

## R307: どのブランチの設定が使われるか

- **Finding**: 設定の読み込み元（管理画面で選ぶ。GitHub Cloud だけ）が既定の Auto のとき、同じリポジトリの信頼できる作者の PR は、**PR の側（機能のブランチ）の** `.coderabbit.yaml` を使う。
  フォークからの PR や、信頼できない作者の PR は、PR の base commit（向け先のブランチの、PR のもとになったコミット）の設定を使う。文書に「`.coderabbit.yaml` を足したり変えたりする
  信頼できる PR は、マージ前にその変更でレビューされる」とある。
- 読み込み元を Default branch や Custom にすると、指定したブランチの最新のコミットのファイルを使う。このリポジトリは
  Auto のままにする前提とする（contracts/coderabbit-config.md）。Default branch でも、信頼できる作者の PR が設定ファイルを
  変えていて、その変更を使う許可（既定で有効）がオンなら、PR の側のファイルを使う。
- **Consequence**: この機能の PR そのものが、新しい設定でレビューされる。SC-001・SC-002 は、この PR で最初に確かめられる
  （[quickstart.md](./quickstart.md)）。フォークからの PR は、その PR の base commit の設定を読む。したがって効くのは、base commit に設定が含まれたあと
  （`main` に向けた PR なら、`main` にマージしてから作った、または更新した PR。`main` 以外に向けた PR なら、そのブランチにも
  設定を取り込んだあと）。spec の Edge Cases の「設定がいつから効くか」と
  User Story の Given（「設定がその PR のブランチに入っている」）は、これに合わせてある。

## R308: 手で頼む操作は残る

- **Finding**: `@coderabbitai review`・`@coderabbitai full review` は、自動のレビューの設定にかかわらず使える（FR-306）。
  設定では何もしなくてよい。

## R309: 管理画面の設定との優先の順番（不確か）

- **Finding**: 文書には、ファイルが読めないときは「中央の設定 → 管理画面の設定 → 既定」の順に使うとある。正しいファイルがあるときの
  管理画面の設定との優先の順番は、はっきり書いていない。`inheritance: true` を書くと、ファイルに無い項目を上の階層から引き継ぐ。
- **Decision**: `inheritance` は書かない（ファイルに書いた項目と既定だけで決まる形にする）。管理画面の設定がファイルを上書きしていないかは、
  実際の PR で確かめる（[quickstart.md](./quickstart.md)）。食い違ったら、管理画面の側を直す（リポジトリの外の操作なので利用者が行う）。

## R310: 費用、秘密の値、アプリへの影響

- **Finding**: リポジトリは公開（PUBLIC）。CodeRabbit の GitHub App はすでに入っている（PR #1 の `coderabbitai` のコメント）。
  追加の費用は無い前提（spec の Assumptions。料金の条件は確かめていない）。
  PR #5 のレビューに「今のプランで使えるレビューは 1 時間に 10 回まで」と出た。push が短い間に重なると、上限に
  かかってレビューが遅れることがある。
- 設定ファイルに秘密の値は無い（FR-307）。Vite のビルドは `index.html` と `src/` から作り、`public/` 以外のリポジトリ直下のファイルを
  出力に含めない。`firebase.json` の `hosting.public` は `dist` なので、デプロイにも入らない（FR-308）。
