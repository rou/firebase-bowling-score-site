# Research: すばやく続けて入力しても、投球を取りこぼさない

原因の確かめ（Issue #21 のコメント）: main の 4d0ba70 で、調査用のテストが送信待ちリストと store の変化のたびに
`store.rollsOf` を見た。8 投中 8 回、1 投ぶん前に戻り、戻っている時間は 6〜10ms だった。その間にキーを送ると、
「7」「2」が `[2]` だけになった（3 回中 3 回）。全体の画面のテストで落ちた `input-lane` も、同じ形で `/` が無視されていた。

トランザクション（`runTransaction`）の書き込みは、SDK の手元のキャッシュに先に入らない（通常の `setDoc` と違い、
待ち時間を埋める表示が無い）。成功の応答と、監視（`onSnapshot`）の更新は別の通り道で届くので、どちらが先かは決まらない。

## R1101. 書けた値を、サーバーから届くまで表示に重ねる（つなぎの表示）

- **Decision**: 送信待ちリストに `settling: Map<docId, { rolls, earlier, timer }>` を持つ。`send` が `written` を返したら、
  その op の `after` を `rolls` に置く。すでにつなぎの表示があれば、前の `rolls` を `earlier` に足してから置き換える。
- **Rationale**: 巻き戻りは「送信待ちから外れた」と「サーバーから届いた」の間の隙間で起こる。その隙間を、書けた値で埋めるのが
  いちばん狭い直し方になる。送信待ちリストは書けたことを知っている唯一の所で、Firebase に依存しないまま持てる（FR-1109）。
- **Alternatives considered**:
  - サーバーの値が届くまで op を外さない: 送信待ちの件数（状態の帯）と「1 つ戻す」の取り消し（まだ送っていない op だけ取り消せる）の意味が変わる。保存した送信待ちリストに書けた op が残り、再読み込みのあとに二重に送るおそれもあるので採らない。
  - `doRoll` で、すばやい入力を待たせる・まとめる: 隙間はなくならず、画面のほかの所（スコア表、今投げる人）は戻ったまま。採らない。
  - 書けたら、手元のキャッシュに書き込んで反映させる: トランザクションとは別の書き込みになり、R1 の「書き込みはすべて runTransaction」に反するので採らない。
  - テストに retries や待ちを足す: 不具合を隠すだけ（FR-1111）。

## R1102. 表示の値と「送信待ち」を分ける

- **Decision**: `outbox.displayFor(docId)` を足し、送信待ちのいちばん新しい `after` → つなぎの表示の `rolls` → `null` の順に返す。
  今の `pendingFor(docId)` は、送信待ちだけを返すまま変えない。`event-store.js` の `setOverlay` は、表示の値の関数（`rollsOf` が使う）と、
  送信待ちかの関数（`isPending` が使う）を別々に受ける。`session.js` は前者に `displayFor`、後者に `pendingFor` を渡す。
- **Rationale**: つなぎの表示の値はもう送り終えているので、「送信待ち」と出してはいけない（FR-1106）。上書きの通知の
  `pendingHere`（`conflicts.js`）も `pendingFor` を使うので、そのままで今と同じ条件になる（FR-1107）。`pendingFor` を変えないので、
  既存のユニットテストと `conflicts.js` を変えずに済む。
- **Alternatives considered**: `pendingFor` につなぎの表示を含める: 「送信待ち」の表示と上書きの通知の条件が変わるので採らない。

## R1103. 置く順番（巻き戻りの隙間を作らない）

- **Decision**: `doFlush` で `written` を受けたら、つなぎの表示を置いてから、op を外して `notify()` する。
- **Rationale**: op を外して `notify()` したあとに置くと、その `notify()` での描き直しで、一瞬だけ前の値が出る（今の不具合と同じ）。
  `onResult` を呼ぶのは今と同じく `notify()` のあと。

## R1104. 置かない場合

- **Decision**: `createOutbox` の deps に `serverRolls(docId)`（任意）を足す。`written` のとき、`serverRolls(docId)` が `after` と同じなら置かない
  （前からのつなぎの表示があれば消す）。`rejected`・`undo-conflict` では置かない（前からのつなぎの表示はそのまま）。
- **Rationale**: 監視の更新が成功の応答より先に届いたときに、つなぎの表示がいつまでも残らないように（FR-1104）。
  `serverRolls` を渡さない（ユニットテストの既存のもの）ときは、いつも置く。

## R1105. 終える条件（サーバーの値が届いたとき）

- **Decision**: `outbox.observe(docId, rolls)` を足す。`session.js` が、`store.onScoreChange` の更新のうち、`hasPendingWrites` も
  `fromCache` も false のものについて呼ぶ。つなぎの表示があるとき:
  - `rolls` が、つなぎの表示の `rolls` と同じ → 終える
  - `earlier` のどれかと同じ → 続ける（遅れて届いた、この端末の前の書き込み。「1 つ戻す」の前の値も含む）
  - どれとも違う → 終える（ほかの端末の変更。サーバーの値で出す）
  終えたら `notify()` する。
- **Rationale**: `store.onScoreChange` の受け手は、`event-store.js` の中で `notify()` より前に呼ばれる。そのため、終えたあとの描き直しは
  サーバーの新しい値で 1 回で済む。手元のキャッシュから来た更新（`fromCache`）は古いことがあるので見ない（30 秒で終わる）。
  「途中まで（先頭からの一部）」で比べると、「1 つ戻す」のあとに戻す前の値が遅れて届いたときに戻ってしまうので、書いた値そのものと比べる（spec の clarify の前の見直し）。
- **Alternatives considered**: どんな更新でも終える: 遅れて届いた古い値で戻るので採らない。

## R1106. 30 秒で終える

- **Decision**: つなぎの表示を置く（置き換える）たびに、30 秒のタイマーをかけ直す。時間が来たら終えて `notify()` する。deps に
  `settleMs`（既定 30000）と `timers`（既定は `setTimeout` / `clearTimeout`）を足し、ユニットテストでは Vitest の偽の時計で確かめる。
- **Rationale**: clarify の答え（30 秒）。監視が切れたままでも、いつまでも古くならない。

## R1107. 画面のテストで、隙間を確実に突く

- **Decision**: `tests/e2e/rapid-input.spec.js` を足す。開発サーバー（5174）では `/src/data/session.js` をページから `import()` できるので、
  ページの中で `getSession(eventId).outbox.subscribe` に受け手を付け、`lastWritten(docId)` が変わった最初の通知の中で、すぐに
  `document.dispatchEvent(new KeyboardEvent('keydown', { key }))` を送る。確かめること:
  1. 「7」→ 書けた瞬間に「2」: サーバーの `rolls` が `[7, 2]`、画面の見出しが次の人に進む
  2. 10 フレーム目で「5」→ 書けた瞬間に「/」: 3 投目に進み、`rolls` が `[..., 5, 5]`
  3. 8 投を続けて入力する間、`store.rollsOf` の長さが一度も短くならない（SC-1103）
- **Rationale**: 受け手は書けた時点の `notify()` の中で同期に呼ばれるので、毎回、隙間の中で入力できる（調査用のテストで、直す前は 3 回中 3 回落ちた）。
  `input-lane` のような「まれに」ではなく、直す前は毎回落ちる。テストのために本体のコードに入口を足さずに済む。
- **Alternatives considered**: 通信を遅くする（`page.route` など）: 成功の応答と監視の更新のどちらを、どれだけ遅らせるかを決めにくく、隙間に入る入力が「まれに」のままになる。採らない。

## R1108. 安定したことの確かめと、所要時間

- **Decision**: `input-lane` と `mark-icons` を、`emulators:exec` の中で全 3 端末の設定と一緒に `--repeat-each=24`（3 端末 × 24 = 72 回以上）で動かし、
  失敗 0 を確かめる。全体の `test:e2e` を `time` 付きで動かし、所要時間と件数を `loop-log.md`（impl-loop）と PR に書く。
  `playwright.config.js` の `retries` は足さない。
- **Rationale**: Issue の終わりの条件。直す前は 72 回中 4 回、全体は 482 秒（241 件通過・1 件失敗・2 件スキップ）。
- **実装のときに分かったこと**: 1 回目の繰り返し（1080 件）で、別の原因の失敗が 2 件あった。
  - `mark-icons` の色のテスト: `buttonLook` は、ボタンを探すことと `getComputedStyle` を別々の呼び出しで行うので、その間に監視の更新で入力画面が描き直されると、外された古いボタンを読み、値がすべて空になる。アプリの不具合ではないので、2 つのボタンを 1 回の `page.evaluate` で同時に読む形に直した（待ちは足していない。FR-1111 に反しない）。
  - `input-lane`: 実行の最初の 1 回だけ、「5」のあとの「/」が効かなかった。trace を残して同じテストを 690 回（3 端末）動かしたが、もう起きなかった。原因は分からないまま記録に残す（直したあとの合計 906 回中 1 回。直す前は 72 回中 4 回）。

## R1109. 記録

- **Decision**: 001 の research.md の R1 に、つなぎの表示の段落を足す（トランザクションは手元のキャッシュに先に入らないので、書けてから届くまで書いた値を出す）。
  `CLAUDE.md` の「画面のテストは…まれに落ちることがある」を、この機能で直したことに書き換え、「実装で気をつけること」の送信待ちリストの行に
  `displayFor`・`observe` の決まりを足す。
