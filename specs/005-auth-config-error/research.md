# Research: 匿名認証の設定の誤りでやり直し続けず、理由を伝える

番号は 005 の R401 から。001 の R1〜R17、002 の R101〜、003 の R201〜 と重ならないようにする。

## R401. 失敗の種類はエラーのコードで分ける

- **Decision**: `signInAnonymously` が投げるエラーの `code`（`auth/...`）で分ける。HTTP の状態（400・403）は使わない。
- **Rationale**: Firebase Auth SDK 13.4.0（`node_modules/@firebase/auth/dist/esm/index-*.js` の `_performFetchWithErrorHandling`）は、
  レスポンス本文の `error.message` を ` : ` の前で切り、決まった表にあればそのコード、無ければ小文字にして空白と `_` を `-` に
  したものをコードにする。HTTP の状態はエラーに残らない。たとえば:
  - `ADMIN_ONLY_OPERATION` → `auth/admin-restricted-operation`（匿名ログインが無効）
  - `OPERATION_NOT_ALLOWED` → `auth/operation-not-allowed`
  - `CONFIGURATION_NOT_FOUND` → `auth/configuration-not-found`（Authentication を始めていない）
  - `API key not valid. Please pass a valid API key.` → `auth/api-key-not-valid.-please-pass-a-valid-api-key.`
  - `Requests from referer <URL> are blocked.` → `auth/requests-from-referer-<url>-are-blocked.`（HTTP リファラーの制限）
  - `Requests to this API identitytoolkit method ... are blocked.` → `auth/requests-to-this-api-identitytoolkit-method-...-are-blocked.`（API の制限）
  - 通信できない・時間切れ → `auth/network-request-failed`
  - 要求が多すぎる → `auth/too-many-requests`
- **Alternatives considered**: レスポンスを横取りして HTTP の状態を見る（SDK の内側に手を入れることになり、壊れやすい）。
  「400 系はすべて設定の誤り」とする（`too-many-requests` も 400 で返るので誤る）。

## R402. 分け方の表

| 分類 | コード（前方一致を含む） | 確かめる所（`cause`） |
|---|---|---|
| 設定の誤り | `auth/admin-restricted-operation`、`auth/operation-not-allowed` | 匿名ログインの有効化（`anonymous-disabled`） |
| 設定の誤り | `auth/configuration-not-found` | Authentication を始めたか（`auth-not-started`） |
| 設定の誤り | `auth/invalid-api-key`、`auth/api-key-not-valid`… 、`auth/api-key-expired`… | `VITE_FIREBASE_API_KEY` の値と、4 つの値が同じプロジェクトのものか（`api-key`） |
| 設定の誤り | `auth/requests-from-referer-`…、`auth/requests-to-this-api-`…、`auth/api-key-service-blocked`…、`auth/identity-toolkit-api-has-not-been-used`… | API キーの制限・Identity Toolkit API（`api-key-restricted`） |
| 設定の誤り | `auth/unauthorized-domain` | 承認済みドメイン（`domain`） |
| 一時的な失敗 | `auth/network-request-failed`、`auth/too-many-requests`、`auth/timeout` | — |
| 分からない | 上のどれでもないもの（`auth/internal-error` を含む） | — |

- **Rationale**: Issue に挙がった 4 つの原因（匿名ログイン、API キーの制限、設定の値、承認済みドメイン）をすべて覆う。
  前方一致にするのは、リファラーや API の名前がコードに入り、毎回違うため。
- 注意: 匿名認証は、ふつう承認済みドメインを確かめない（承認済みドメインが効くのは、ポップアップなどのログインの画面）。
  表に入れるのは、もし返ってきたときに正しく伝えるため。README でも「ふつうは要らないが、確かめる所」として書く。
- 接続の設定がプロジェクトと合わない場合（spec の FR-401）: 識別の要求は API キーだけでプロジェクトを決めるので、ほかのプロジェクトの
  キーなら識別はそのプロジェクトで済んでしまい、誤ったキーなら `api-key-not-valid` になる。識別で見つけられるのは後者で、`api-key` の
  手がかりに「4 つの値（`VITE_FIREBASE_*`）が同じプロジェクトの『マイアプリ』から写したものか」を含める。前者（識別は済み、
  Firestore の書き込みが拒まれる）は、この機能の範囲の外（識別の失敗ではない）。003 の README の手順で、4 つを同じ画面から写すよう書いてある。
- **Alternatives considered**: 設定の誤りのコードを完全一致だけにする（リファラーの制限が「分からない」に落ちる）。

## R403. 分ける処理と状態の管理は、Firebase に依存しない純粋なモジュールにする

- **Decision**: `src/data/auth-errors.js`（コードを分ける純粋関数と、確かめる所の文）と、`src/data/auth-status.js`
  （識別の状態、やり直しの間隔、表示のための購読）を作る。どちらも Firebase・DOM に依存させない。
  `src/firebase.js` が、`signInAnonymously` の結果をこれに渡し、やり直しの時期を受け取る。
- **Rationale**: 002 の `deadline.js`、001 の `outbox.js` と同じく、Vitest と偽のタイマーでテストを先に書ける。
  `firebase.js` は Emulator がないと読み込めないので、やり直しの決まりをそこに置くとユニットテストができない。
- **Alternatives considered**: `firebase.js` の中に書く（テストが画面のテストだけになり、遅く、間隔の確かめが難しい）。

## R404. やり直しの決まり

- **Decision**:
  - 一時的な失敗・分からない失敗: これまでどおり 1 秒から倍にして最大 30 秒の間隔でやり直す。`online` の合図でもやり直す。
  - 設定の誤り: やり直さない。`online` の合図でもやり直さない。ページを読み込み直したときだけ、もう一度試す。
  - 分からない失敗は、同じコードが 3 回続いたら表示する（1 回目・1 秒後・3 秒後の失敗で、約 3 秒後に出る）。
    違うコードに変わったら数え直す。一時的な失敗が挟まったら数え直す。
  - 成功したら、表示を消し、数と間隔を戻す。
- **Rationale**: spec の FR-402・FR-403・FR-411。保存済みの識別がある端末は `signInAnonymously` を呼ばないので影響しない。
- **Alternatives considered**: 設定の誤りでも、長い間隔（例: 5 分）でやり直す（設定を直したことに自動で気づけるが、
  spec の FR-402 と SC-402 に反し、利用者は「読み込み直す」で足りる）。

## R405. 幹事の操作は、設定の誤りならすぐ返す

- **Decision**: `admin-ops.js` の `connected()` が待つものを、`authReady` から「識別が済むか、設定の誤りで止まるか」に
  変える（`auth-status.js` の `waitForAuth()`）。設定の誤りなら、`code: 'auth-config'` のエラーですぐ失敗させる。
  待っている途中で設定の誤りが分かった場合も、その時点で失敗させる。10 秒の上限（`withDeadline`）はそのまま外側にかける。
  `friendlyError` は `auth-config` を「アプリの設定に問題があるため保存できませんでした。画面の上の「詳しく」を見てください。」にする。
  `isConnectionError` は `auth-config` を通信の失敗に含めない（トップ画面とゲームの準備で、通信の文を出さないため）。
- **Rationale**: spec の FR-406・SC-403（1 秒以内）。入力の確かめは、これまでどおり `connected()` の前（002 の FR-106）。
- 分からない失敗の間は、識別をやり直しているので、これまでどおり 10 秒の上限で通信の文が出る。帯には識別できていないことが出ている。
- **Alternatives considered**: `authReady` を失敗で終わらせる（Promise は一度しか決まらないので、読み込み直さずに直ったとき
  使えなくなる。ほかの呼び出し元の `authReady.then` も壊れる）。

## R406. 表示は状態の帯に、`<details>` で「詳しく」を開く

- **Decision**: `src/ui/components/status-bar.js` が `auth-status.js` を購読し、設定の誤り（または 3 回続いた分からない失敗）の
  とき、帯に「⚠ アプリの設定に問題があるため保存できません」（分からない失敗は「⚠ 端末を識別できていないため保存できません」）、
  「読み込み直す」ボタン、`<details>`（`<summary>` が「詳しく」）を出す。開くと、確かめる所の文と、`エラーのコード: <code>` が出る。
  コードは 80 文字で切る。
- **Rationale**: spec の Clarifications（帯に短い文、詳しくで手がかり）と FR-404・FR-405。`<details>` は素の HTML で、
  キーボードと読み上げに対応する。状態の帯はどの画面にもある（`main.js` が画面を移るたびにつけ直す）。
  イベントを開いていない画面（トップ）でも出す。
- 文は記号（⚠）と文字で伝え、色だけに頼らない。ボタンと「詳しく」はタップ領域 44px 以上（既存の `.btn` と同じ）。
- API キーなどの設定の値は出さない。コードにリファラーの URL が入ることはあるが、それはデプロイ先のドメインで、秘密ではない。
- **Alternatives considered**: トースト（消えてしまい、あとから開いた人が見られない）。専用の画面に移す（入力の途中の画面を
  奪う。投球の入力は端末に貯められるので、画面は使えるままのほうがよい）。

## R407. 画面のテストでは、識別の要求を横取りして失敗を模す

- **Decision**: Playwright の `page.route('**/accounts:signUp*', ...)` で、Emulator（9199）への識別の要求に、
  `{ "error": { "code": 400, "message": "ADMIN_ONLY_OPERATION" } }` などを 400 で返す。要求の回数を数えて、やり直さないことを
  確かめる。通信できない場合は `route.abort()`（`auth/network-request-failed` になる）。横取りをやめると識別が済む。
- **Rationale**: Emulator では匿名ログインを無効にできず、API キーの制限も無いので、本物の設定の誤りは作れない。
  SDK はレスポンスの本文からコードを作るので（R401）、本文を本番と同じ形にすれば同じ道を通る。
- 観察の時間: やり直しの間隔は 1・2・4・8 秒なので、10 秒待って要求が 1 回のままなら、やり直していないと言える
  （SC-402 の 5 分を、テストでは間隔から縮めて確かめる。偽のタイマーでの 5 分の確かめはユニットテストで行う）。
- **Alternatives considered**: `import.meta.env` で失敗を起こすテスト用の分岐を入れる（本番のコードにテストの道ができる）。

## R408. 本番の原因の特定（手作業）

- **Decision**: 作者の本番の URL を開き、(1) ブラウザの開発者ツールのネットワークで `accounts:signUp` のレスポンス本文の
  `error.message`、(2) 実装後は帯の「詳しく」のコードを見て、R402 の表で原因を決め、Firebase コンソール（または Google Cloud の
  「API とサービス」→「認証情報」）で直す。結果（原因の種類と直し方）を、この下の「本番で確かめた結果」に書く。
  本番のプロジェクト ID、API キー、ドメインは書かない。
- **Rationale**: spec の FR-410 と Clarifications。コードの変更は、この結果を待たずに進める。

### 本番で確かめた結果

- 2026-11-29（利用者が Firebase コンソールで確かめた）: 作者の本番のプロジェクトでは、Authentication をまだ始めていなかった。
  Authentication のページが、設定の画面ではなく「始める」ボタンだけの初めの画面になる。この状態では匿名ログインが使えず、
  `accounts:signUp` が 400 を返す。コードは `auth/configuration-not-found`（`CONFIGURATION_NOT_FOUND`）の見込み。
  始めたうえで匿名ログインだけが無効なら `auth/admin-restricted-operation` になる。
- 直し方: Firebase コンソールの Authentication で「始める」を押し、「ログイン方法」で「匿名」を有効にする。
- 2026-11-29（利用者が開発者ツールで確かめた）: 本番の `accounts:signUp` の 400 のレスポンス本文の `error.message` は
  `ADMIN_ONLY_OPERATION`（`auth/admin-restricted-operation`）だった。上の見込み（`CONFIGURATION_NOT_FOUND`）とは違い、
  原因は「Authentication は始めてあるが、匿名ログインが有効でない」（R402 の `anonymous-disabled`）。
- 直し方（このコードの場合）: Firebase コンソールの「Authentication」→「ログイン方法」で「匿名」を有効にする。
- 2026-11-29（利用者が確かめた）: 「匿名」を有効にしたあと、本番の URL でイベントを作れた（識別が済んだ）。T016 は終わり。
- README の手順 1 の 2 に、「Authentication を始める（『始める』を押す）」ことを、はっきり書く（FR-409 の (a)）。

## R409. 読み書きの回数

- **Decision**: Firestore の読み書きは増えない。001 の R15 の見込みは変えない。
- **Rationale**: 変えるのは識別のやり直しと表示だけ。設定の誤りのときは、識別の要求がむしろ減る（やり直さない）。
  Authentication の匿名ログインは Spark で無料。

## R410. API キーを制限するときに許すもの

- **Decision**: README（spec の FR-409 の (b)）には、API キーを制限する場合に、(1) アプリケーションの制限（HTTP リファラー）で
  デプロイ先のドメイン（`https://<サイト>.web.app/*`、`https://<サイト>.firebaseapp.com/*`、独自ドメインがあればそれ）を許し（開発サーバーはつねに Emulator につなぐので要らない。003 の R203）、(2) API の制限で Identity Toolkit API（識別）、Token Service API
  （識別の更新）、Cloud Firestore API（読み書き）を許す、と書く。制限しないこと（Firebase の既定）も選べると書く。
- **Rationale**: このアプリがブラウザから使う Google の API は、この 3 つだけ（Firebase Auth の匿名ログインと、Firestore）。
  Token Service API が無いと、1 時間ごとの識別の更新が失敗する。リファラーの制限は、`requests-from-referer-` のコード（R402）になる。
- **Alternatives considered**: 制限を勧めない（API キーは秘密ではないが、制限すると他のサイトから使われにくくなる。選べるように書く）。
