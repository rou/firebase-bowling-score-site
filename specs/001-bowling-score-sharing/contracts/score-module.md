# Contract: スコア計算モジュール（`src/score/`）

DOM・Firebase・時刻に依存しない純粋関数だけを置く（憲章 III）。実装より先に、Vitest のテストを
`tests/unit/` に書く。試作版 `prototype/bowling.html` の `next` / `analyze` / `marks` の考え方を
受け継ぐ。

## `src/score/bowling.js`

### `nextRoll(rolls) → { done: false, frame, ball, maxPins } | { done: true }`

- `frame`: 0〜9（次に投げるフレーム）
- `ball`: 0〜2（そのフレームの何投目か）
- `maxPins`: 今立っているピンの本数（1〜10）
- 入力ボタンの出し方（FR-011、FR-012）は、ここから決める:
  - `maxPins === 10` のとき: 0〜9 と「X」を押せる
  - `maxPins < 10` のとき: 0〜`maxPins - 1` と「/」（`maxPins` 本）を押せる

### `analyze(rolls) → { frames: Frame[10], total: number }`

- `Frame = { rolls: number[], cumulative: number | null }`
- `cumulative` は、ボーナス投球がそろって点が決まったときだけ値が入る。それまでは null（FR-019）。
- `total` は、決まったフレームまでの累計点。

### `frameMarks(frameIndex, frameRolls) → string[]`

- 1〜9 フレーム目は 2 つ（ストライクは `['', 'X']`）、10 フレーム目は 3 つの記号を返す。
- 記号は `X`（10 本）、`/`（スペア）、`-`（0 本）、それ以外は数字（FR-019）。

### `isValidRolls(rolls) → boolean`

- 各要素が 0〜10 の整数か、1 フレームで 10 本を超えないか、10 フレーム目より先に投球が無いか、を確かめる。
  書き込む前と、サーバーから読んだあとに使う（R12）。

### `applyRoll(rolls, pins) → number[]`

- `nextRoll(rolls)` の範囲に入らない `pins` を渡すと例外を投げる。新しい配列を返し、`rolls` は変えない。

## `src/score/ranking.js`

入力の `entries` は `{ playerId, name, family, rolls, handicap, lane }` の配列（1 ゲーム分）。
`lane === null` のものは除いて計算する。

| 関数 | 返す値 | 要件 |
|---|---|---|
| `rankPlayers(entries)` | `[{ rank, playerId, name, family, scratch, handicap, total, inProgress }]` をハンデ込みの点の高い順に | FR-022、FR-025、FR-026 |
| `rankFamilies(entries)` | `[{ rank, family, average, members, inProgress }]`。`average` は小数第 1 位に丸めた、1 人あたりのハンデ込みの平均 | FR-023、FR-025、FR-026 |
| `rankFamiliesOverall(entriesByGame)` | 同じ形。`average` は、家族の全ゲームのハンデ込みの点の合計を、投げた（人数 × ゲーム）で割った値 | FR-024 |

- 同点は同じ順位にし、次の順位はその人数分飛ばす（1, 1, 3）（FR-025）。
- 丸める前の値で並べ、表示するときに丸める。
- `rolls` が空のメンバーは、ランキングに出さない。

## `src/score/order.js`

### `nextPlayerInLane(entries, currentPlayerId) → playerId | null`

- `entries` は 1 レーン・1 ゲーム分で、`order` の順に並んでいる。
- `currentPlayerId` の次から順に見て、`nextRoll(rolls).done === false` の最初のメンバーを返す。
  全員が終わっていたら null（FR-014）。

## `src/score/edit.js`

### `replaceFrame(rolls, frameIndex, newFrameRolls) → number[]`

- `frameIndex` のフレームの投球を `newFrameRolls` に差し替え、ほかのフレームの投球はそのまま残して組み立て直す（spec のストーリー 6、FR-007）。
- 結果が `isValidRolls` を満たさないときは例外を投げる。`rolls` は変えない。

## 必須のテストケース（憲章 III、SC-007）

| ケース | rolls | 合計 |
|---|---|---|
| オールガター | `0` × 20 | 0 |
| パーフェクト | `10` × 12 | 300 |
| オールスペア（5-5、10 フレーム目の 3 投目は 5） | `5` × 21 | 150 |
| ストライクとスペアの組み合わせ | `[10, 7,3, 9,0, 10, 0,8, 8,2, 0,6, 10, 10, 10,8,1]` | 167 |
| 10 フレーム目がオープン | 9 フレームまで 0、`[3, 4]` | 7 |
| 10 フレーム目がスペア | 9 フレームまで 0、`[7, 3, 5]` | 15 |
| 10 フレーム目が X, X, X | 9 フレームまで 0、`[10, 10, 10]` | 30 |
| 10 フレーム目が X のあとスペア | 9 フレームまで 0、`[10, 7, 3]` | 20 |
| 途中（ボーナス待ち） | `[10, 3]` | `cumulative` はどちらも null、`total` は 0 |
| 不正な入力 | `[7, 5]`、`[11]`、`[-1]`、`[1.5]`、22 投 | `isValidRolls` が false |

ランキングのテストでは、同点、`lane === null` のメンバー、途中のメンバー、1 家族だけのイベント、
ハンデがゲームごとに違う場合を必ず入れる。
