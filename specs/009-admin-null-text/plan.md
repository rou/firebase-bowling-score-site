# Implementation Plan: 幹事画面に「null」という文字が出ないようにする

**Branch**: `009-admin-null-text` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/009-admin-null-text/spec.md`（GitHub Issue #11）

## Summary

幹事画面の `render()` が `body.replaceChildren(...)` に `null` をそのまま渡し、DOM がそれを文字列の `"null"` として
入れている。`src/ui/dom.js` に、`el()` の子と同じ決まりで中身を入れ替える `setChildren(node, ...children)` を足し
（research.md の R801・R802）、`el()` と `setChildren()` の両方が同じ子の整え方（`childList()`）を使うようにする。
各画面（閲覧・入力・参加用 QR・幹事）と状態の帯とフッターの `replaceChildren(...)` を、すべて `setChildren(...)` に
置き換える（R803）。子の整え方はユニットテストで、画面に `null`・`undefined` が出ないことは画面のテストで確かめる（R804・R805）。
データ・ルール・依存・見た目は変えない。

## Technical Context

**Language/Version**: 001 と同じ。JavaScript（ES2022、ES Modules）、HTML、CSS

**Primary Dependencies**: 001 と同じ（`firebase`、QR コードのライブラリ）。新しい依存は入れない（開発用の依存も足さない。R804）

**Storage**: 変更なし（[data-model.md](./data-model.md)）

**Testing**:
- 新しい `tests/unit/dom-children.test.js`（Vitest、`environment: 'node'` のまま。DOM を使わずに `childList()` と、
  偽の要素を渡した `setChildren()` を確かめる。R804）
- 新しい `tests/e2e/no-null-text.spec.js`（Playwright。幹事画面の 4 通りと、閲覧・入力・参加用 QR。R805）
- 既存のテスト（unit・rules・e2e）がすべてそのまま通ること（SC-803）

**Target Platform**: 001 と同じ（スマホのブラウザ、iPad、PC）

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: 該当なし（Firestore の読み書きは変わらない。描き直しの回数も変わらない）

**Constraints**: 描き直しても入力中の欄の値が残る（`deferWhileEditing`・`keepDraft` の扱いを変えない）。文字は HTML として
解釈しない（`innerHTML` を使わない。CLAUDE.md の決まり）

**Scale/Scope**: `src/ui/dom.js` の変更と、`src/ui/views/{admin,viewer,input,share}.js`・`src/ui/components/status-bar.js`・
`src/main.js` の `replaceChildren` の置き換え（15 か所。R803）。ユニットのテスト 1 つと画面のテスト 1 つの追加

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | ✅ | 見た目とレイアウトを変えない。画面のテストは既存の端末の設定（iPhone SE・iPad・幅 360px・768px）で動く |
| II. 投球記録が唯一の正 | ✅ | データの形を変えない |
| III. スコア計算は純粋関数・テストファースト | ✅ | `src/score/` は触らない。ユニットテストと画面のテストを先に書き、失敗を確かめてから直す（R806） |
| IV. オフラインに強く | ✅ | 送信待ちリストと書き込みは触らない |
| V. シンプルさ | ✅ | 依存を足さない。素の JavaScript。`el()` と同じ決まりを 1 か所（`childList()`）にまとめる（R802） |
| VI. 無料枠で運用 | ✅ | 読み書きの回数は変わらない |
| VII. 安全性 | ✅ | ルールも認証も変えない。文字は DOM がテキストとして入れる（HTML として解釈されない。R802） |
| VIII. 日本語 UI とテーマ | ✅ | 文言を変えない。意味の無い英語の文字（`null`）が出なくなる |

Phase 1 の設計のあとで見直しても、違反は無い。

## Project Structure

### Documentation (this feature)

```text
specs/009-admin-null-text/
├── spec.md
├── plan.md              # このファイル
├── research.md          # R801〜R806
├── data-model.md        # 変更なし
├── quickstart.md
├── contracts/
│   └── dom-children.md
├── checklists/
├── loop-log.md
└── tasks.md             # /speckit-tasks が作る
```

### Source Code (repository root)

```text
src/
├── main.js                        # 変更: フッターの replaceChildren を setChildren に
├── ui/dom.js                      # 変更: childList()・setChildren() を足し、el() は childList() を使う
├── ui/components/status-bar.js    # 変更: replaceChildren を setChildren に（2 か所）
└── ui/views/
    ├── admin.js                   # 変更: 3 か所（Issue の 2 か所の null はこれで消える）
    ├── viewer.js                  # 変更: 3 か所
    ├── input.js                   # 変更: 4 か所
    └── share.js                   # 変更: 2 か所
CLAUDE.md                          # 変更: 「実装で気をつけること」に setChildren の決まりを足す
tests/
├── unit/dom-children.test.js      # 新規: R804
└── e2e/no-null-text.spec.js       # 新規: R805
```

**Structure Decision**: 001 の構成のまま。新しいファイルはテストだけ。`el()` の呼び方と、各画面の組み立て方は変えない。
`router.js` の引数の無い `root.replaceChildren()`（空にするだけ）と、要素を 1 つずつ入れる `append`・`prepend`・`replaceWith`
（いつも要素を渡している）は対象の外（R803）。

## Complexity Tracking

違反は無いので、記入しない。
