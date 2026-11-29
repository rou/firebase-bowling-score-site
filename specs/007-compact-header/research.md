# Research: 上部の表示を整理する

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

番号は 007 の R601〜。001 の research.md（R1〜R17）を前提にする。

## R601: フッターを置く場所

- **Decision**: `index.html` の `<main id="app">` の後に `<footer id="footer">` を置き、`src/main.js` の `onRoute`（状態の帯を
  付け直す所）で、画面が変わるたびに中身を作り直す。中身は `src/ui/components/page.js` の `pageFooter(route)` が作る。
  イベントの画面（`viewer`・`input`・`admin`・`share`）のときだけ中身を作り、`top` と `notfound` では空にする。
- **Rationale**:
  - フッターに要るのは、イベントの ID と今の画面の名前だけで、どちらもルートの情報で分かる。イベントの読み込みを
    待たないので、読み込み中とイベントが見つからないときも出せる（FR-602）。
  - `main` の外に置くと、フッターがページの最後の「contentinfo」のランドマークになる（`main` の中の `footer` は
    ランドマークにならない）。
  - 4 つの画面のそれぞれに足すより、1 か所で済む。画面の描き直し（`store.subscribe`）のたびに作り直さない。
- **Alternatives considered**:
  - 各画面で `pageHeader` と同じく `pageFooter(state, current)` を描き直す: 4 つの画面に同じ変更が要り、描き直しの
    たびにリンクを作り直す。退けた。
  - 画面の下に固定する: 入力画面でパッドと場所を取り合い、Issue の目的（高さを増やす）に反する（spec の Assumptions）。

## R602: 入力パッドとフッターの関係

- **Decision**: フッターは画面に固定せず、文書の流れの中（`main` の後）に置く。入力パッド（`.pad`、`position: sticky;
  bottom: 0`）は `main` の中のスコア表の列の最後にあるので、スクロールの途中では画面の下に貼り付き、最後まで
  スクロールすると本来の位置（`main` の最後の近く）に戻る。フッターはその下に出る。CSS の変更は要らない
  （フッターの重なりの順は `.pad` の `z-index: 10` より下のまま。フッター自身に `position` を付けない）。
- **Rationale**: `sticky` の要素は、それを含む箱（スコア表の列）の中でしか動かない。フッターは `main` の外なので、
  パッドがフッターに重なることも、フッターがパッドを隠すこともない（FR-603）。iPad の横（`.split` の 2 列）でも、
  パッドは左の列の中、フッターはページの最後で、同じ。
- **Alternatives considered**: 入力画面だけフッターを隠す: Issue は「パッドの下に置くなど」と言っており、入力画面からも
  幹事の画面に行ける方がよい。退けた。

## R603: 通知（トースト）の位置

- **Decision**: 変えない。`#toasts` は `position: fixed; bottom: 0` で、`body.has-pad #toasts { bottom: var(--pad-height, 0px) }`
  の `--pad-height` は、いまはどこでも設定されていない（通知は入力画面でも画面の下に出ている）。フッターは文書の流れの中に
  あるので、通知の位置に影響しない（FR-605）。
- **Rationale**: 通知と入力パッドの重なりの扱いは、この Issue の範囲の外。気づいた点として残す（直すなら別の Issue）。
- **Alternatives considered**: この機能で `--pad-height` を設定する: Issue の範囲を広げるので、しない。

## R604: フッターのリンクの見た目と「今いる画面」の示し方

- **Decision**（Clarifications の答え）:
  - フッターは `<nav aria-label="幹事と共有">` の中に、`<a class="footlink">` を 2 つ並べる。枠を付けない文字のリンク
    （下線あり）。`display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; padding: 0 12px;`
    で押せる範囲を 44px 以上にする。文字は 16px。色は `--mute`（両テーマで 4.5:1 以上。001 の a11y のテストで確かめ済みの色）。
  - 今いる画面のリンクには `aria-current="page"` を付け、太字にし、先頭に「●」を付ける。「●」は `<span aria-hidden="true">`
    に入れ、読み上げとアクセシビリティの名前（「幹事」「参加用 QR」）に含めない。今いる画面のリンクは下線を消し、
    文字色を `--ink` にする（色・下線だけでなく、太字と「●」でも分かる）。
- **Rationale**: 控えめにして、上部の 2 つのボタンと見分けがつくようにする。名前が変わらないので、
  `getByRole('link', { name: '参加用 QR' })` はそのまま通る（FR-611）。
- **Alternatives considered**: CSS の `::before` で「●」を出す: 読み上げで読まれることがあり、`content` の代替テキストの
  書き方はブラウザで差がある。退けた。

## R609: 通知とフッターのリンクの重なり（実装中に分かった。利用者が決めた）

- **Decision**: `.pagefoot` の中で、リンクの下に `<p class="pagefoot-copy">© 2026 rou</p>`（`--mute`、16px）を置き、
  `.pagefoot` の下の余白を `calc(max(96px, var(--toasts-h, 0px) + 16px) + env(safe-area-inset-bottom))` にする。`--toasts-h` は、
  `src/main.js` が `#toasts` を `ResizeObserver` で見て、出ている通知の全体の高さを `<html>` に書く。通知の位置と見た目（`#toasts`）は変えない。
- **Rationale**: 通知は閉じるまで画面の下に固定で残る（001 の ui-screens.md）。幹事の画面では保存のたびに「保存しました」が出るので、
  余白が無いと、ページの最後でもフッターのリンクが通知（高さはおよそ 44px のボタン＋上下 8px ＋下の 12px で 72px 前後）の下に
  隠れる（`create-event.spec.js` の「参加用 QR」のリンクを押す所が、これで落ちた）。著作権の表示（約 25px）と 96px の余白で、
  リンクの下端は画面の下から 120px ほど上になり、通知 1 件より上に出る。著作権の表示は `LICENSE` の「Copyright (c) 2026 rou」と同じ。
- **Alternatives considered**: 出ている通知の高さを測って余白を変える（動きが増える）、成功の通知を自動で消す（001 の決まりを変える）、
  通知を閉じてから押す（使う人の手間が増える）。利用者が「フッターに大きめの余白と著作権の表示」を選んだ。
  はじめは 96px の決まった余白にしたが、幅 360px では通知が折り返して 2〜3 行になり、複数件も重なるので、PR #15 のレビューの
  指摘を受けて、出ている通知の高さに合わせて余白を広げる形にした（最小は 96px のまま）。

## R605: 上部のナビゲーション

- **Decision**: `pageHeader()` のリンクを「スコアを見る」「入力する」の 2 つにする。今いる画面の示し方はこれまでどおり
  （`aria-current="page"` と、塗りの見た目のための `aria-pressed="true"`）。幹事・参加用 QR の画面では、2 つとも
  選ばれていない。
- **Rationale**: 既存の見た目の決まり（`.btn[aria-pressed="true"]`）を変えずに済む。2 つなら幅 360px で 1 行に収まる
  （各ボタンは 16px の 5〜6 文字＋余白で 100px 前後）。

## R606: 数字だけのゲームの切り替え

- **Decision**: `gameTabs()` を次の形にする:
  - 外側は、これまでどおり `<div class="seg" role="group" aria-label="ゲーム">`。
  - 先頭に `<span class="seg-label" aria-hidden="true">ゲーム:</span>`（ボタンにしない。読み上げでは、グループの名前
    「ゲーム」で伝わるので、二重に読ませない）。
  - ボタンは `<button class="btn seg-num" aria-label="ゲーム n" aria-pressed>` で、見える文字は番号だけ。
  - `.seg-num` は `min-width: 44px; padding: 0 8px; justify-content: center; font-variant-numeric: tabular-nums;`。
    `.seg` は `align-items: center` を足す。
- **Rationale**: `aria-label` が名前になり、見える文字（番号）を含むので、見える文字と名前が食い違わない（WCAG 2.5.3）。
  名前「ゲーム 2」で探すテスト（`create-event`・`edit-game`・`connection-wait`）はそのまま通る（FR-611）。選んでいる
  見た目は、これまでどおり `aria-pressed="true"` の塗り（形が変わる）。4 ゲームなら「ゲーム:」＋ 44px × 4 ＋ 間で
  250px ほどで、幅 360px で 1 行に収まる。
- **Alternatives considered**: `<span class="visually-hidden">ゲーム </span>2` で名前を作る: 名前は同じになるが、
  `aria-label` の方が Issue の書き方どおりで短い。退けた。

## R607: 画面のテスト

- **Decision**: 新しく `tests/e2e/compact-header.spec.js` を作り、次を確かめる（各プロジェクト: iPhone SE、iPad 縦・横、幅 360px・768px）:
  1. 4 つの画面で、上部のナビゲーションのリンクが 2 つ（「スコアを見る」「入力する」）で、同じ行に並ぶ（上端の位置が同じ）。
  2. 4 つの画面で、フッターに「幹事」「参加用 QR」のリンクがあり、今いる画面のリンクだけに `aria-current="page"` が付く。
     幹事・参加用 QR の画面では、上部のリンクに `aria-current` が無い。
  3. 閲覧画面から、フッターの「参加用 QR」と「幹事」で移れる。
  4. 4 ゲームのイベントで、ゲームの切り替えのボタンは名前「ゲーム 1」〜「ゲーム 4」で見つかり、見える文字は番号だけ、
     選んでいるボタンだけ `aria-pressed="true"`。幅 360px で 4 つが同じ行に並ぶ。
  5. 入力画面で、スクロールの途中ではパッドが画面の中に見え、フッターと重ならない。最後までスクロールすると、
     フッターの上端がパッドの下端より下にある（重ならない）。
  6. トップの画面ではフッターが空（リンクが無い）。
- `tests/e2e/a11y-theme.spec.js` の `audit()` のタップ領域の対象に `footer a` を足す（フッターのリンクは `.btn` ではないので、
  いまの対象 `a.btn` から漏れる）。コントラストと文字の大きさの確かめは、いまの対象のまま（フッターの文字も対象に入るか確かめる）。
- 既存のテストは、探し方を変えずに通ることを確かめる（FR-611・SC-605）。とくに、名前「ゲーム n」のボタンを探す `create-event.spec.js`・
  `edit-game.spec.js`・`connection-wait.spec.js`、名前「参加用 QR」のリンクを探す `create-event.spec.js`、全画面を調べる
  `a11y-theme.spec.js`。
- **Rationale**: 画面だけの変更なので、ユニットテストとルールのテストは足さない（`src/score/` もルールも変えない）。

## R608: 読み書きの回数

- **Decision**: 変わらない。001 の R15 の見込みはそのまま。フッターはルートの情報だけで作り、Firestore を読まない。
