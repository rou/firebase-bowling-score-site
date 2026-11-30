# Implementation Plan: すばやく続けて入力しても、投球を取りこぼさない

**Branch**: `012-settle-written-rolls` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-settle-written-rolls/spec.md`

## Summary

Issue #21 に対応する。送信待ちリスト（`src/data/outbox.js`）は、送信が成功するとすぐに op を外すので、
サーバーの新しい値が `onSnapshot` で届くまでの一瞬（6〜10ms）、画面の `rolls` が 1 投ぶん前に戻る。その間の入力は、
無視されるか、直前の投球を上書きして消す。

送信待ちリストに「つなぎの表示」（送り終えたが、まだサーバーから届いていない最新の値）を足して直す。

- 書けたら、op を外す**前に**、つなぎの表示を docId ごとに置く（R1101・R1103）。送信中にその書き込みか後の更新がもう届いていたら置かない（R1104）。
- 表示に使う値は、送信待ち → つなぎの表示 → サーバーの値の順にする。そのための `displayFor(docId)` を足す。今の `pendingFor(docId)` は送信待ちだけを返すまま残す（R1102）。「送信待ち」の表示と上書きの通知は、今と同じく送信待ちだけを見る（FR-1106・FR-1107）。
- どの更新が新しいかは、スコアのドキュメントの `updatedAt`（サーバーの時刻）を数にした「版」で決める。送信の結果が、書く前の版（`base`）を返す。サーバーの更新が届いたら、`session.js` が `outbox.observe(docId, version)` で知らせる。版が `base` より新しければ（この書き込みか、その後の書き込み）終え、古ければ（遅れて届いた前の更新）続ける（R1104・R1105。PR #22 のレビューで、値の比べからこの形に変えた）。
- 30 秒たったら終える（clarify。R1106）。時計は差し替えられるようにして、ユニットテストで確かめる。
- 画面のテストに、送信の成功の瞬間に必ず次のキーを送るテストを足す（R1107）。retries は足さない。

## Technical Context

**Language/Version**: JavaScript（ES Modules、素の DOM）

**Primary Dependencies**: 変えない（実行時は `firebase` と `qrcode-generator` だけ）。新しい依存は入れない

**Storage**: 変えない。つなぎの表示はメモリだけに持つ（`localStorage` に保存しない。FR-1108）。[data-model.md](./data-model.md)

**Testing**:
- unit: `tests/unit/outbox.test.js` に、つなぎの表示の始まり・終わり・優先・30 秒のテストを足す（FR-1112）。先に書いて、失敗を確かめる
- e2e: `tests/e2e/rapid-input.spec.js` を足す（FR-1113。R1107）。直す前の main で落ちることを確かめる
- 繰り返し: `input-lane` と `mark-icons` を全体と同じ条件で 72 回以上（SC-1102。quickstart.md）
- 既存の `conflicts`・`history`・`offline-sync`・`conflict`・`connection-wait` のテストをそのまま通す

**Target Platform**: スマホとタブレットのブラウザ（画面のテストの 5 つの端末）

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: 変えない。つなぎの表示は docId ごとに 1 つで、30 秒で消えるので、メモリは増えない

**Constraints**: 送信待ちリストは Firebase に依存しない（FR-1109）。サーバーの更新の版は、`session.js` から `observe` で受け取る

**Scale/Scope**: `outbox.js`（つなぎの表示）、`event-store.js`（表示の値と「送信待ち」を別の関数で受ける）、`session.js`（つなぐ）、ユニットテスト 1 つ、画面のテスト 1 つ、記録（`CLAUDE.md`、001 の research.md の R1 への追記）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | 合格 | 画面の見た目を変えない |
| II. 投球記録が唯一の正 | 合格 | 保存するのは `rolls` だけのまま。つなぎの表示は、書けた `rolls` を一時的に出すだけで、点数などを保存しない |
| III. スコア計算は純粋関数・テストファースト | 合格 | `src/score/` を変えない。ユニットテストと画面のテストを先に書き、失敗を確かめてから直す |
| IV. オフラインに強く | 合格 | 投球が消える不具合を直す（考え方に沿う）。送信待ちリストの保存と送り方は変えない。書き込みは `runTransaction` のまま |
| V. シンプルさ | 合格 | 依存を足さない。送信待ちリストに Map とタイマーを足すだけ |
| VI. 無料枠で運用 | 合格 | 読み書きの回数は変わらない（新しい読み取りは無い。R15 の見込みは変えない） |
| VII. 安全性 | 合格 | ルールを変えない |
| VIII. 日本語 UI とテーマ | 合格 | 文言を変えない |
| 開発ワークフロー | 合格 | specify → clarify → plan → tasks の順 |
| 品質ゲート（マージ前） | 合格 | `test:unit`・`test:rules`・`test:e2e` を通す |

違反は無い。Phase 1 のあとに見直しても同じ。

## Project Structure

### Documentation (this feature)

```text
specs/012-settle-written-rolls/
├── plan.md              # この計画
├── research.md          # R1101〜R1109
├── data-model.md        # つなぎの表示の形（メモリだけ）
├── quickstart.md        # 確かめ方（繰り返しと所要時間の測り方）
├── contracts/
│   └── outbox-settle.md # 送信待ちリストと event-store の API の変更
├── checklists/
└── tasks.md             # /speckit-tasks で作る
```

### Source Code (repository root)

```text
src/data/outbox.js          # つなぎの表示（settling）、displayFor、observe、settleMs・timers の deps
src/data/event-store.js     # setOverlay(rollsFn, pendingFn): 表示の値と「送信待ち」を別に受ける。versionOf と、ScoreChange の version
src/data/session.js         # displayFor / pendingFor を store に渡し、onScoreChange で observe(docId, version) を呼ぶ
src/data/firestore-sender.js # written のとき、書く前の版（base）を返す（PR #22）
tests/unit/outbox.test.js   # つなぎの表示のテスト
tests/e2e/rapid-input.spec.js  # 送信の成功の瞬間に次のキーを送るテスト
specs/001-bowling-score-sharing/research.md  # R1 に、つなぎの表示の段落を足す
CLAUDE.md                   # 不安定なテストの記述と、送信待ちリストの決まりを直す
```

**Structure Decision**: `src/score/`、`src/ui/`（`input.js` の `doRoll` を含む）、`conflicts.js`、`history.js`、ルール、
`playwright.config.js`（retries を足さない）、`prototype/bowling.html` には触らない。`doRoll` は `store.rollsOf` を通して値を読むので、
`rollsOf` の値が戻らなくなれば、判定（`/` と今投げる人）も正しくなる（FR-1102）。`firestore-sender.js` は、書く前の版（`base`）を結果に足すだけで、書き方と判定（`decide`）は変えない（PR #22）。

## Complexity Tracking

違反は無いので記入しない。
