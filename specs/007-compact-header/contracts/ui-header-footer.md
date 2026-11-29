# UI 契約: 上部のナビゲーション・フッター・ゲームの切り替え

**Feature**: [spec.md](../spec.md) | 001 の [ui-screens.md](../../001-bowling-score-sharing/contracts/ui-screens.md) の「全画面に共通する表示」に、上部のナビゲーションとフッターの決まりを足す（この契約の §1・§2）。閲覧画面の「ゲームの切り替え」の書き方（ゲーム 1、ゲーム 2…）は、この契約の §3 で置き換える。

## 1. 上部のナビゲーション（`pageHeader(state, current)`）

対象: `viewer`・`input`・`admin`・`share` の画面。

```html
<header class="topbar">
  <div><h1>{イベント名}</h1><div>{日付} ・ {n} ゲーム</div></div>
  <nav class="nav" aria-label="画面の切り替え">
    <a class="btn" href="#/e/{id}"       [aria-current="page" aria-pressed="true"]>スコアを見る</a>
    <a class="btn" href="#/e/{id}/input" [aria-current="page" aria-pressed="true"]>入力する</a>
  </nav>
</header>
```

- リンクは 2 つだけ（FR-601）。`current` が `viewer` か `input` のときだけ、そのリンクに `aria-current="page"` と
  `aria-pressed="true"` を付ける。`admin`・`share` では、どちらにも付けない（FR-604）。
- 幅 360px で 2 つが 1 行に並ぶ（SC-601）。

## 2. フッター（`pageFooter(route)`、`<footer id="footer">` の中身）

対象: `route.name` が `viewer`・`input`・`admin`・`share` のとき。`top`・`notfound` では `#footer` を空にする（FR-602）。
画面が変わるたび（`main.js` の `onRoute`）に作り直す。イベントの読み込みの状態に関係なく出す。

```html
<footer id="footer" class="pagefoot">
  <nav aria-label="幹事と共有">
    <a class="footlink" href="#/e/{id}/admin" [aria-current="page"]>[<span aria-hidden="true">● </span>]幹事</a>
    <a class="footlink" href="#/e/{id}/share" [aria-current="page"]>[<span aria-hidden="true">● </span>]参加用 QR</a>
  </nav>
  <p class="pagefoot-copy">© 2026 rou</p>
</footer>
```

- 今いる画面のリンクだけに `aria-current="page"` を付け、先頭に `aria-hidden` の「● 」を入れる（FR-604a）。
  アクセシビリティの名前は「幹事」「参加用 QR」のまま。
- 見た目: 枠なしの文字のリンク（下線あり、色 `--mute`）。押せる範囲は 44×44px 以上、文字 16px。今いる画面は太字・
  下線なし・色 `--ink`・「●」（色や下線だけに頼らない）。
- 画面に固定しない。`main` の後に置き、`position` を付けない（R602）。入力画面では、最後までスクロールしたとき
  入力パッドの下に出る（FR-603）。
- 上端に区切りの線（`--line`）、左右の余白は `main` と同じ（`max(16px, env(safe-area-inset-left))`）。
- リンクの下に著作権の表示（`--mute`、16px）。下の余白は `calc(max(96px, var(--toasts-h, 0px) + 16px) + env(safe-area-inset-bottom))`
  にして（`--toasts-h` は出ている通知の全体の高さ。`main.js` が書く）、通知が何行・何件でも、最後までスクロールすればリンクが通知より
  上に出るようにする（FR-604b、research.md の R609）。

## 3. ゲームの切り替え（`gameTabs(gameCount, selected, onSelect)`）

対象: 閲覧・入力・幹事のゲームごとの割り当て・投球の修正。引数と、押したときのふるまいは変えない。

```html
<div class="seg" role="group" aria-label="ゲーム">
  <span class="seg-label" aria-hidden="true">ゲーム:</span>
  <button type="button" class="btn seg-num" aria-label="ゲーム 1" aria-pressed="true">1</button>
  <button type="button" class="btn seg-num" aria-label="ゲーム 2" aria-pressed="false">2</button>
  …
</div>
```

- 見える文字は番号だけ。アクセシビリティの名前は「ゲーム n」（FR-607）。選んでいるボタンは `aria-pressed="true"`
  （これまでどおり塗りで示す）。
- 「ゲーム:」はボタンにしない。読み上げはグループの名前「ゲーム」で伝わるので `aria-hidden`。
- 各ボタンは 44×44px 以上、番号は 16px 以上（FR-608）。折り返してよい（`.seg` は `flex-wrap: wrap`）。
  幅 360px で 4 ゲームなら 1 行に収まる（SC-601）。

## 4. 変えないもの

- 状態の帯（`#status`）と通知（`#toasts`）の位置と見た目（FR-605、R603）。
- 文言「スコアを見る」「入力する」「幹事」「参加用 QR」（FR-610）。
- 閲覧画面の「投球を入力するときは、上の「入力する」を選んでください。」。
