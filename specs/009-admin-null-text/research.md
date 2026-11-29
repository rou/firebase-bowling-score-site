# Research: 幹事画面に「null」という文字が出ないようにする

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

## R801: 原因

- **Decision**: 原因は、`Element.replaceChildren(...nodes)` が `null` を飛ばさないこと。DOM の仕様では、`append`・`prepend`・
  `replaceChildren` の引数のうち `Node` でないものは文字列に変えて `Text` にする（`null` は `"null"`、`undefined` は `"undefined"`）。
  `src/ui/views/admin.js` の `render()` は、編集期間内のときの `expired ? el(...) : null` と、家族が 0 件のときの
  `familiesSection()` の戻り値 `null` を、そのまま渡している。
- **Rationale**: `el()` の子は `src/ui/dom.js` の `append()` が `null`・`undefined`・`false` を飛ばすので起きない。直接
  `replaceChildren` を呼ぶ所だけが、その決まりを通らない。
- **Alternatives considered**: なし（Issue の調べと同じ）。

## R802: 共通の入れ替えの関数

- **Decision**: `src/ui/dom.js` に次を足す（形は [contracts/dom-children.md](./contracts/dom-children.md)）。
  - `childList(children)`: 子の並びを、入れる順の `Node` か文字列の配列に整える。`null`・`undefined`・`false` を飛ばし、配列は
    中に入っている順に平らにする。`typeof c === 'object'` のもの（要素）はそのまま、それ以外は `String(c)` にする
    （`0` と `''` は飛ばさない）。DOM の `Node` に頼らない（`Node` の無い Node.js でも動く）。
  - `setChildren(node, ...children)`: `node.replaceChildren(...childList(children))`。
  - `el()` の子は、`childList(children)` の順に 1 つずつ `node.append(c)` で入れる（今の `append()` を置き換え、決まりを 1 か所にする。
    引数に広げないのは、子が多いときに引数の数の上限にかからないようにするため。PR #17 のレビュー）。
- **Rationale**: 文字列は `append`・`replaceChildren` が `Text` にするので、`document.createTextNode(String(c))` と同じく
  HTML として解釈されない。`el()` の決まりと入れ替えの決まりが同じ関数を通るので、食い違わない（FR-803）。
  `instanceof Node` を `typeof === 'object'` にしても、子として渡すのは要素・文字・数・配列・`null` だけなので、ふるまいは変わらない。
- **Alternatives considered**:
  - Issue の案 1（`admin.js` で `.filter(Boolean)`）: ほかの画面で同じことが起きうる。`filter(Boolean)` は `0` と `''` も消すので、
    `el()` の決まりとも食い違う。利用者の決めたこと（Clarifications）で退けた。
  - 名前を `replace()` にする: `String.prototype.replace` などと紛らわしいので、`setChildren` にした。

## R803: 置き換える所

- **Decision**: `src/` の `replaceChildren(` で引数のあるもの 15 か所を、すべて `setChildren(` にする:
  `admin.js` 3、`viewer.js` 3、`input.js` 4、`share.js` 2、`status-bar.js` 2、`main.js` 1（フッター）。
  `main.js` の `replaceChildren(...(pageFooter(route) ?? []))` と `share.js` の `...(m && ... ? [m] : [])` は、
  `setChildren(footerHost, pageFooter(route))`・`setChildren(status, m && state.eventMissing ? m : null)` のように、広げる手間を省いてよい。
- **対象の外**: `router.js` の引数の無い `root.replaceChildren()`（空にするだけで、`null` は入らない）。`append`・`prepend`・
  `replaceWith` を 1 つの要素で呼ぶ所（`main.js` の見つからない画面、`toast.js`、`top.js`、各画面の `root.append(head, body)`、
  `status-bar.js` の認証の表示）。どれも、いつも要素を渡している。
- **Rationale**: SC-804 は `replaceChildren` の直接の呼び出しを 0 にすることで確かめられる（`grep` で見る）。

## R804: ユニットテスト

- **Decision**: `tests/unit/dom-children.test.js` を Vitest の `node` の環境で書く。`childList()` は戻り値の配列を見る
  （`null`・`undefined`・`false` を飛ばす、`0`→`"0"`、`''`→`''`、入れ子の配列、要素に見立てたオブジェクトはそのまま、
  `'<b>x</b>'` は文字列のまま）。`setChildren()` は `replaceChildren` を記録する偽の要素で、整えた並びが 1 回で渡ることを見る。
  「文字が HTML として解釈されない」「前の中身が消える」は DOM の `replaceChildren` の性質なので、画面のテスト（R805）で
  実物を確かめる。
- **Rationale**: 開発用の依存（jsdom など）を足さずに済む（グローバルの決まり「推測で依存を足さない」）。
- **Alternatives considered**: jsdom を足して `environment: 'jsdom'` にする: 依存が増える。必要な確かめは R805 で足りる。

## R805: 画面のテスト

- **Decision**: `tests/e2e/no-null-text.spec.js` を足す。`seedEvent` で次を作り、`#app` の `innerText` が `/\bnull\b/` と
  `/\bundefined\b/` に合わないことを確かめる（メンバーと家族の名前は日本語で、これらの文字を含めない）。
  1. 幹事画面: 編集期間内・家族 0 件（Issue の条件）／編集期間内・家族 2 件／編集期間後・家族 0 件／編集期間後・家族 2 件。
     あわせて、「編集期間は終わりました」の案内と「家族」の見出しが、出るべきときだけ出ることを確かめる（FR-802）。
  2. 幹事画面（編集期間内・家族 0 件）でメンバーを 1 人追加し、描き直したあとも `null` が無いこと（US1 の 5）。
  3. 閲覧・入力（レーンを選ぶ画面と、レーン 1 の入力画面）・参加用 QR（家族 1 件以上のイベント）。あわせて、ページの下の
     フッター（`#footer`）と状態の帯にも `null`・`undefined` が無いこと。
  4. 前の中身が消えること: 2 の描き直しのあとで、「メンバー」の見出しが 1 つだけであること（中身が重ならない）。
  5. 文字が HTML として解釈されないこと: 3 のイベントの 1 人の名前を `<b>山田</b> 健` にし、閲覧画面にその文字がそのまま
     出て、スコア表の中に `b` の要素ができないこと（FR-806）。
  待つのは、各画面の見出しや欄（「イベント」の見出し、スコア表など）が出てから。
- **Rationale**: FR-805 と Clarifications のとおり。`expired` は `seedEvent` にある。

## R806: 進め方（テストを先に）

- **Decision**: R804 と R805 のテストを先に書き、`childList`・`setChildren` が無いことでユニットテストが、幹事画面の `null` で
  画面のテストの 1（編集期間内）が失敗することを確かめてから、`dom.js` と各画面を直す。
- **Rationale**: 憲章 III の進め方と、002 以降の不具合の直し方に合わせる。
