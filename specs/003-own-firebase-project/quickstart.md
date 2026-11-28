# Quickstart: だれでも自分の Firebase プロジェクトで動かせるようにする

## 1. 自動のテスト

```bash
npm run test:unit    # firebase-config と deploy-check のテストを含む
npm run test:rules
npm run test:e2e
```

**期待する結果**: すべて通る（SC-205）。

## 2. clone した直後と同じ状態で動く（User Story 1、SC-201）

手元の `.firebaserc` を一時的に退かして確かめる。

```bash
mv .firebaserc /tmp/firebaserc.bak
npm run test:rules && npm run test:e2e
npm run emulators          # 別のターミナルで npm run dev を動かし、イベントを作って入力できる
printf '{ "projects": { "default": "not-a-real-project-003" } }\n' > .firebaserc
npm run test:rules         # 手元の指定が本物の ID でも、Emulator（demo）だけで通る（US1 の受け入れシナリオ 3）
mv /tmp/firebaserc.bak .firebaserc
```

clone した直後のリポジトリでも確かめるなら: `git clone . /tmp/bowling-clone && cd /tmp/bowling-clone && npm ci && npm run test:unit && npm run test:rules`

**期待する結果**: どれも `.firebaserc` 無しで通る。`git status` に何も出ない。

## 3. 公開前の確かめ（User Story 3、SC-204）

本番の値を書いた `.env.production.local` が無い状態で:

```bash
npm run build                                   # 止まり、足りない 4 項目の名前が出る
VITE_USE_EMULATOR=1 npm run build               # 止まり、開発用の設定を外すよう出る
VITE_FIREBASE_API_KEY=x VITE_FIREBASE_AUTH_DOMAIN=x VITE_FIREBASE_PROJECT_ID=my-app VITE_FIREBASE_APP_ID=x \
  GCLOUD_PROJECT=other npm run build            # 止まり、デプロイ先と接続の設定が違うと出る
VITE_FIREBASE_API_KEY=x VITE_FIREBASE_AUTH_DOMAIN=x VITE_FIREBASE_PROJECT_ID=my-app VITE_FIREBASE_APP_ID=x \
  npm run build                                 # 通る
```

**期待する結果**: 止まった 3 つでは `dist/` が新しく作られない。終了コードは 0 以外になる。

## 4. 自分のプロジェクトへのデプロイ（User Story 2、SC-202・SC-203、手での確認）

README の「自分の Firebase プロジェクトで動かす」だけを見て、上から順に行う。

**期待する結果**:
- 公開された `https://<ID>.web.app` で、イベントの作成・入力・別の端末での閲覧ができる。
- `git status` に、追跡中のファイルの変更が 1 つも出ない。
- `.firebaserc` を消した状態で `npx firebase deploy` を動かすと、どこにもデプロイされずに止まる（spec の Edge Cases）。

## 5. 依存ライブラリの著作権の表示が残る（FR-212）

```bash
npx vite build --mode e2e --outDir /tmp/dist-lic --emptyOutDir
grep -c "@license" /tmp/dist-lic/assets/*.js      # 0 より大きい
grep "^## " /tmp/dist-lic/third-party-licenses.md   # @firebase/* (Apache-2.0)、qrcode-generator (MIT) などが並ぶ
head -3 /tmp/dist-lic/licenses/Apache-2.0.txt     # Apache License Version 2.0 の全文
```

**期待する結果**: 3 つとも、表示が残っている。`--mode e2e` は、手元の接続の設定に左右されずに作るため（R206）。
