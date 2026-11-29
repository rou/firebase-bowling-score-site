# Quickstart: 匿名認証の設定の誤りでやり直し続けず、理由を伝える

コマンドは CLAUDE.md の「コマンド」のとおり。

## 1. 自動のテスト

```bash
npm run test:unit     # tests/unit/auth-errors.test.js・auth-status.test.js を含む
npm run test:rules    # ルールは変えないが、通ることを確かめる
npm run test:e2e      # tests/e2e/auth-config-error.spec.js を含む
```

一部だけ動かすとき:

```bash
npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test auth-config-error --project=iphone-se"
```

画面のテストで確かめること（research.md の R407 のとおり、識別の要求を横取りする）:

| シナリオ | 期待 |
|---|---|
| 400 `ADMIN_ONLY_OPERATION` | 5 秒以内に帯に設定の問題の文と「読み込み直す」。10 秒待っても識別の要求は 1 回。「詳しく」を開くとコードと確かめる所 |
| 400 `CONFIGURATION_NOT_FOUND` | 同じ（確かめる所は「Authentication を始めたか」） |
| 設定の誤りの間に「イベントを作る」 | 1 秒以内にフォームに設定の問題の文。入力が残る |
| 設定の誤りの間に投球を入力 | 送信待ちに残り、帯に件数と設定の問題の文の両方が出る |
| 400 の知らないコード | 約 3 秒後に「端末を識別できていない」。要求はやり直され続ける。横取りをやめると文が消える |
| 識別の要求が通信できない（abort） | 設定の問題の文は出ない。横取りをやめると識別が済み、送信待ちが送られる |
| 幅 360px | 帯を開いてもページ全体が横にずれない |

## 2. 手で確かめる（本番、作者）

1. 直す前に、本番の URL を開き、開発者ツールのネットワークで `accounts:signUp` の 400 のレスポンス本文の `error.message` を見る。
   実装をデプロイしたあとなら、帯の「詳しく」のコードでもよい。
2. research.md の R402 の表で原因を決め、R408 の「本番で確かめた結果」に書く（本番のプロジェクト ID・API キー・ドメインは書かない）。
3. Firebase コンソールで直す（Authentication を始める、「匿名」を有効にする、など）。
4. ページを読み込み直し、帯の文が消えて、イベントを作れ、別の端末で開いた参加用の URL で投球が数秒で反映されることを確かめる。

## 3. README の手順を確かめる

README の「自分の Firebase プロジェクトで動かす」だけを見て、新しい Firebase プロジェクトで識別が済むところまで進められること（SC-405）。
「識別に失敗したとき」の表のコードと、画面の「詳しく」のコードが照らせること。
