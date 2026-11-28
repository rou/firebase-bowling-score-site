# Research: だれでも自分の Firebase プロジェクトで動かせるようにする

番号は 001（R1〜R17）、002（R101〜R111）と重ならないよう R201 から付ける。

## R201. デプロイ先の指定（`.firebaserc`）をリポジトリの管理から外す

- **Decision**: `.gitignore` に `.firebaserc` を足し、`git rm --cached .firebaserc` で追跡から外す。手元のファイルは消さない。
  使う人は `npx firebase use --add` で自分の手元に作る。
- **Rationale**: OSS として、使う人ごとにデプロイ先が違い、リポジトリに置く正しい値が無い（spec の背景）。
  追跡したままだと `firebase use --add` で追跡中のファイルが書き換わり、その人のプロジェクト ID が PR に混ざりやすい（FR-201・FR-202）。
  これまでの履歴にあるのは `demo-bowling` だけなので、履歴を書き換える必要は無い。
- **Alternatives considered**:
  - 追跡したまま `default: demo-bowling` を置き、別名（`prod` など）を各自が足す: 足した時点で追跡中のファイルが変わるので、FR-202 を満たさない。
  - `.firebaserc.example` を置く: 中身は `firebase use --add` が作るので、雛形は要らない（YAGNI）。

## R202. テストと Emulator は `--project demo-bowling` を明示する

- **Decision**: `package.json` の `emulators` と `test:rules` に `--project demo-bowling` を付ける。`test:e2e` には既に付いている。
- **Rationale**: これまでは `.firebaserc` の `default` に頼っていた。R201 で外すと、clone した直後は指定が無い。
  `--project` は `.firebaserc` より優先されるので、手元に本番のプロジェクトを指定してあっても、Emulator はつねに demo を使う（FR-203・FR-204）。
  `demo-` で始まる ID は Emulator 専用で、本物のサービスに一切つながらない（Firebase の決まり）。
- **Alternatives considered**: 指定が無いときの Emulator の既定（`demo-no-project`）に任せる: 警告が出るうえ、
  e2e の fixtures（`demo-bowling`）と ID が食い違う。

## R203. Emulator につなぐときは、アプリの接続先をつねに demo にする

- **Decision**: 接続の設定を組み立てる部分を、純粋な関数として `src/firebase-config.js` に分ける。
  Emulator につなぐとき（`DEV`、または `VITE_USE_EMULATOR=1`）は、環境変数を見ずに demo の値を返す。
  そうでないときは `VITE_FIREBASE_*` の値を返す。`src/firebase.js` はこれを使う。
- **Rationale**: Vite は `.env.local` をどのモードでも読む。そこに本番の値を書いた人が `npm run dev` を動かすと、
  これまでは本番の ID のまま Emulator につながり、データが別の名前の場所に入っていた。値を見ないようにすれば、
  開発用の環境は手元のファイルに左右されない（FR-204）。純粋な関数にすれば、ユニットテストで確かめられる。
- **Alternatives considered**: 手順書で「`.env.local` に本番の値を書かない」と注意するだけ: 守られないことがある。

## R204. 公開用のビルドの前に、接続の設定を確かめる

- **Decision**: `vite.config.js` に、`build` のときだけ動くプラグインを足す。モードが `e2e` 以外のときは、
  `loadEnv` で読んだ値を確かめる。問題があれば、項目名と手順書の場所を含む日本語の文を出してビルドを止める。
  確かめる中身は `scripts/deploy-check.js` の純粋な関数 `findDeployProblems(env, { deployProject })` に置き、
  ユニットテストを書く。止めるのは次の場合。
  1. `VITE_USE_EMULATOR` が `1`（FR-208）
  2. `VITE_FIREBASE_API_KEY`・`VITE_FIREBASE_AUTH_DOMAIN`・`VITE_FIREBASE_PROJECT_ID`・`VITE_FIREBASE_APP_ID` のどれかが空（FR-207）
  3. `VITE_FIREBASE_PROJECT_ID` が `demo-` で始まる（Emulator 専用の値のまま公開しようとしている）
  4. デプロイ先（R205 の `GCLOUD_PROJECT`）が分かっていて、`VITE_FIREBASE_PROJECT_ID` と違う
  5. 開発用のビルドになっている（Vite の `config.env.DEV` が true。`NODE_ENV=development` のまま `vite build` を動かすと
     こうなる）。アプリは `DEV` を見て Emulator につなぐ（R203）ので、1 と同じく公開しても使えない（FR-208。PR #1 のレビューで指摘）
- **Rationale**: 設定が欠けたまま作ると、アプリは demo の値で組み立てられる。公開しても、開いた人はイベントを作れない。
  ビルドの時点で止めれば、公開する前に気づく（User Story 3）。`loadEnv` は環境変数とファイルを、Vite 本体と同じ優先順で読む。
  4 は、プロジェクトを切り替えたのに設定のファイルを直し忘れた場合に、別のプロジェクト向けのビルドを公開してしまうのを防ぐ（FR-206 の安全網）。
- **Alternatives considered**:
  - アプリが実行時に気づいて画面に出す: 公開したあとでしか分からない。
  - 別のスクリプトを `npm run build` の前に動かす: `npx vite build` を直接動かすと通り抜けてしまう。

## R205. `firebase deploy` の前に自動でビルドする（`predeploy`）

- **Decision**: `firebase.json` の `hosting` に `"predeploy": ["npm run build"]` を足す。
- **Rationale**: Firebase CLI は `predeploy` を、プロジェクトのフォルダで、`GCLOUD_PROJECT`（デプロイ先の ID）を
  環境変数に入れて動かす（`firebase-tools` 15.37.0 の `lib/deploy/lifecycleHooks.js` で確かめた）。
  ビルドのし忘れや古い `dist` の公開を防げる。R204 の確かめが必ず通るので、デプロイ先と接続の設定の食い違いにも気づける。
  シェルの変数を書かないので、Windows でも同じに動く。
- **Alternatives considered**: `npm run deploy` のスクリプトを足す: `npx firebase deploy` を直接動かすと通り抜けてしまう。

## R206. 画面のテストのビルドは `--mode e2e` にする

- **Decision**: `playwright.config.js` の本番ビルドの起動を `npx vite build --mode e2e --outDir dist-e2e ...` にする。
  R204 の確かめは、モードが `e2e` のときは動かさない。
- **Rationale**: 画面のテストは、本番と同じ作り方のビルド（Service Worker を含む）を、Emulator につないで試す（001 の T055）。
  これは R204 の 1 と 3 にかかってしまう。モードを分ければ、テスト専用だと明示できる（spec の Edge Cases）。
  `vite build` はモードにかかわらず本番ビルドになる（`import.meta.env.PROD` が true）。なので Service Worker の確かめは変わらない。
- **Alternatives considered**: `VITE_USE_EMULATOR=1` かつ `demo-` の ID なら通す: `.env.local` に残った開発用の設定と区別できない。

## R207. 接続の設定の置き場所と、プロジェクトの切り替え

- **Decision**: 接続の設定は `.env.production.local` に書く（`.gitignore` の `.env*` で除外済み）。プロジェクトを切り替えるときは、
  `npx firebase use <別名>` と、このファイルの書き換えを行う。書き換えを忘れると R204 の 4 で止まる。
- **Rationale**: 使う人の多くは 1 つのプロジェクトしか持たない。いちばん単純な形にし、切り替えの食い違いは確かめで防ぐ（憲章 V）。
- **Alternatives considered**: プロジェクトごとに `.env.<ID>.local` を置き、`--mode <ID>` でビルドする: 切り替えは楽になるが、
  1 つしか持たない人にも仕組みの理解を求めることになる。必要になったら足せる。

## R208. 読み書きの回数と費用

- **Decision**: 変更なし。001 の R15 の見込みはそのまま。
- **Rationale**: アプリの動き、データの形、ルールを変えない（FR-210）。デプロイは Spark プランの範囲で行える。

## R209. 対象外

- 自動でデプロイする仕組み（CI）、独自の設定の画面や道具、履歴の書き換えは作らない（spec の Assumptions）。
