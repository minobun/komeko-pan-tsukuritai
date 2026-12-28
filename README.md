# komeko-pan-tsukuritai
米粉パンを作りたい人を応援するサイトです。

## 開発

```bash
npm install
cp .env.local.example .env.local  # 値を埋める
npm run dev
```

仕様は `docs/mvp/spec.md`、タスク分解は `docs/mvp/wbs.md` を参照。
システム構成図・ディレクトリ構成は [docs/architecture.md](docs/architecture.md) を参照。

## 環境変数

アプリ（`src/` 配下）の環境変数はすべて `src/lib/env.ts` 経由で参照する
（直接 `process.env` を参照しないこと。`src/lib/__tests__/env.test.ts` が検査する）。
一覧は `.env.local.example` と一致させる。

| 変数 | 用途 | 必須 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | SupabaseプロジェクトURL | ✅（未設定でもビルド・表示は継続、データは空になる） |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase匿名キー | ✅（同上） |
| `REVALIDATE_SECRET` | 手動再検証 `POST /api/revalidate` の認証 | API利用時 |
| `NEXT_PUBLIC_SITE_URL` | canonical・OGP・sitemapの本番URL | 任意（未設定は *.vercel.app） |
| `NEXT_PUBLIC_CONTACT_FORM_URL` | お問い合わせフォームURL | 任意（未設定は「準備中」表示） |
| `VERCEL_URL` / `VERCEL_ENV` | Vercelが自動設定（プレビューURL・環境判定） | 設定不要 |

`scripts/check-links.mjs`（CI専用）は上記とは別に `SUPABASE_URL` /
`SUPABASE_SERVICE_ROLE_KEY` / `SITE_URL` / `REVALIDATE_SECRET` を使う
（下記「必要なリポジトリシークレット」参照）。

## リンク死活チェック（WBS 6.4）

`.github/workflows/link-check.yml` は手動実行（Actionsタブの workflow_dispatch）のときだけ `scripts/check-links.mjs` を実行し、
レシピの外部リンクを確認して `recipes.status` を更新します。

- 404 / 410 / 接続不能 → `link_broken` に変更（一覧・詳細から自動的に外れる）
- 復活を検知したら `published` に戻す
- 403 / 429 などbot避けの可能性があるものは判定を保留し、statusを変えない
- `status = 'hidden'`（削除依頼対応）は対象外

実行結果はワークフローのサマリに出ます（週次の確認は WBS 8.2）。

### 必要なリポジトリシークレット

| シークレット | 用途 | 必須 |
| --- | --- | --- |
| `SUPABASE_URL` | Supabaseプロジェクトのurl | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | statusの更新（RLSをバイパスするため service_role が必要） | ✅ |
| `SITE_URL` | 更新後にISRキャッシュを再検証する対象 | 任意 |
| `REVALIDATE_SECRET` | 同上（`/api/revalidate` のシークレット） | 任意 |

手動実行は Actions タブの "Link check" から `workflow_dispatch` で行えます。

## データの管理（data/*.json）

レシピ・銘柄などのデータは `data/<テーブル名>.json` で管理し、PRでレビューしてから反映する。

**このリポジトリは公開されている。** `data/` やPR・イシューに書いたものは誰でも見られるので、キー・パスワード・接続文字列・個人の情報は書かない（詳しくは `docs/adding-recipes.md`）。

- **反映:** `data/` の変更が main に入ると `.github/workflows/data-sync.yml` が Supabase に反映する（ファイルが正。ファイルにない行は削除。1テーブル10件を超える削除は安全のため止まる）。反映後に `/api/revalidate` でサイトのキャッシュを更新する。`data/` だけの変更では Vercel のビルドは走らない。
- **テーブル変更:** `supabase/migrations/` に追加したマイグレーションも、main に入ると同じワークフローがデータの反映より先に `supabase db push` で本番DBに当てる（未適用のものだけ）。手元で `npx supabase db push` を打つ必要はない。
- **書き出し:** Actions タブの "Data export" を手動実行すると、今のDBの中身を `data/` に書き出したブランチができる。初回の取り込みや、DBとのずれの確認に使う。
- **必要なシークレット:** `SUPABASE_URL`、`SUPABASE_ANON_KEY`（書き出し用・読み取りのみ）、`SUPABASE_SERVICE_ROLE_KEY`（反映用）、`SUPABASE_DB_URL`（テーブル変更用。DBの接続文字列）、任意で `SITE_URL` と `REVALIDATE_SECRET`。

## 利用価値の計測

アクセス数ではなく、「米粉パンを作るための情報が実際に使われているか」を見るための計測。
Vercel Web Analytics（`src/app/layout.tsx` の `<Analytics />`）はページビューだけを数える。
Hobbyプランでは独自イベント（クリックなど）が使えないため、操作の計測は既存の Supabase に匿名で記録する。
追加の課金・新しいアカウントは要らない（Supabase Free の容量の範囲で動く。下記「上限」参照）。

### 記録するもの・しないもの

- **記録する:** 操作の種類、対象の銘柄IDまたはレシピID、「作ってみた」の結果、時刻、セッションID。
- **セッションID:** ブラウザのタブごとの乱数（`sessionStorage`）。タブを閉じると消え、別のタブ・別の日とはつながらない。遷移率の計算と二重計測の防止にだけ使う。
- **記録しない:** IPアドレス、User-Agent、Cookie、端末の識別子、ログイン情報、閲覧URLやリファラ、自由記述。
- **サービス側のログ:** 記録の送信先の Supabase は、通信の受け口のログ（IPアドレス・User-Agentなど）をサービスの運用のために短期間持つ。これは `usage_events` には入らず、集計にも使わない。
- **置き場所:** セッションIDは Cookie ではなく `sessionStorage` に置く。Cookie はリクエストのたびにサーバーへ送られて期限まで残り、`localStorage` は日をまたいで残るため、どちらも「タブを閉じたら消える」にならない。
- **送らない場合:** 本番ドメイン以外（プレビュー・ローカル）、ボットらしいUser-Agent、自動操作のブラウザ（`navigator.webdriver`）、Do Not Track / Global Privacy Control が有効なブラウザ、プライバシーポリシー（`/privacy`）の「利用状況を送信する」を外したブラウザ。
- **送信を止める設定:** `/privacy` のスイッチで選べる（初期はオン）。外すと、このブラウザからは利用状況の計測も Vercel Web Analytics のページビューも送らない（`beforeSend` で落とす）。設定は `localStorage` に印だけ残し、送信しない。Do Not Track / Global Privacy Control も同じく両方に効く。バナーは出さない。
- 「作ってみた」に答えたことは、同じブラウザで二度聞かないために `localStorage` に「レシピIDと答え」だけを残す。これは送信しない。

### イベント

1セッション（タブ）で同じ対象への同じ操作は1件にまとめる（ブラウザ側と DB の一意制約の両方で）。

| イベント | いつ記録するか | 対象 |
| --- | --- | --- |
| `session_start` | タブで最初にサイトを開いたとき | なし |
| `brand_view` | 銘柄の詳細ページを開いたとき | 銘柄ID |
| `brand_select` | レシピ一覧の「銘柄」で銘柄を選んだとき | 銘柄ID |
| `recipe_view` | レシピの詳細ページを開いたとき | レシピID |
| `outbound_click` | 「〇〇でレシピを見る」（公式レシピへの外部リンク）を押したとき。詳細ページとトップのおすすめの両方 | レシピID |
| `made_it` | レシピ詳細の「作ってみた？」で「うまくできた」「うまくいかなかった」を押したとき。同じタブでの答え直しは最後の答えを残す | レシピID・結果 |

外部リンクのクリックは「レシピを開いた」だけで、作れたかどうかは分からない。
調理の成否は `made_it` だけで数え、クリックと混ぜない。

### 指標の定義

いずれも直近 7日 または 28日（実行時点から遡る）。件数は断りがなければ「セッション数」。

| 指標 | 定義 | 率の分母 |
| --- | --- | --- |
| 訪問セッション | 期間内に何かのイベントがあったセッション | — |
| 銘柄を選んだ | `brand_view` または `brand_select` があったセッション | 訪問セッション |
| 銘柄を比べた | 異なる2銘柄以上を見た・選んだセッション | 訪問セッション |
| レシピ詳細を見た | `recipe_view` があったセッション | 訪問セッション |
| 公式レシピを開いた | `outbound_click` があったセッション | レシピ詳細を見た |
| 作ってみたに回答した | `made_it` があったセッション | 公式レシピを開いた |
| 作ってみた：成功／失敗 | 回答の数（1セッション1レシピにつき1件） | 成功＋失敗 |

銘柄別（`usage_by_brand`）: 詳細を見たセッション、レシピ一覧で選んだセッション、そのどちらか、
そのうち同じセッションで公式レシピを開いたセッションと、その割合。

レシピ別（`usage_by_recipe`）: 詳細を見たセッション、公式レシピを開いたセッション
（トップのおすすめからを含む）、詳細を見てそのレシピの公式レシピを開いたセッションと
その割合（外部リンク率）、作ってみたの成功・失敗の数。

### 計測結果の確認手順

Supabase のダッシュボード → SQL Editor で実行する（集計関数は匿名キーからは呼べない）。

```sql
select * from usage_summary(7);    -- 全体の件数と遷移率（直近7日）
select * from usage_summary(28);   -- 同（直近28日）
select * from usage_by_brand(28);  -- 銘柄別
select * from usage_by_recipe(28); -- レシピ別
```

記録が届いているかの確認（本番に出した直後など）:

```sql
select event_type, count(*), max(created_at) from usage_events
where created_at > now() - interval '1 day' group by 1 order by 1;
```

本番サイトをスマホで開き、銘柄の詳細 → レシピの詳細 → 「レシピを見る」 → 「作ってみた？」の順に操作して、
数分以内に各イベントが1件ずつ増えていれば動いている。

### 失敗しても止めない作り

- 送信はページの表示が終わってから、待たずに投げる（`fetch` の `keepalive`）。結果は待たず、失敗は捨てる。
- Vercel のサーバー関数は使わない（ブラウザから Supabase の `log_usage_event` を直接呼ぶ）。ページの表示・キャッシュ・Vercelの利用量に影響しない。
- 外部リンクは普通のリンクのまま。計測が動かなくてもリンクは開く。
- DB 側の `log_usage_event` は、不正な組み合わせ・存在しない（または非公開の）ID・上限超えをエラーにせず黙って捨てる。

### 上限（ボット・連打・荒らし対策）

匿名キーは公開されているので、誰でも `log_usage_event` を呼べる。数字を守るため次を入れている。

- 1セッションあたり200件まで。全体で1時間あたり500件まで（超えた分は捨てる）。普段は届かない想定の値で、届いたら荒らしを疑う目安にもなる。
- 同じセッション・同じ操作・同じ対象は1件だけ（DBの一意制約）。
- 銘柄ID・レシピIDは実在し、レシピは公開中のものだけ受け付ける。
- 上限・一意・値のチェックはすべてDB側（`log_usage_event`）で行う。ブラウザ側の二重送信防止は通信を減らすためで、守りの本体ではない。

数字の改ざんを完全に防ぐものではない。急に不自然な増え方をしたら、セッションごとの件数を見て判断する。
1件は索引込みで200バイト前後なので、上限いっぱいが続いても1日あたり2〜3MBで、Supabase Free（DB 500MB）をすぐには圧迫しない。

### 権限（セキュリティ）

- `usage_events` は RLS 有効・ポリシーなしで、`anon` / `authenticated` からテーブルと連番の権限を外している。匿名キーで読む・直接書く・変える・消すことはできない。
- 匿名キーで呼べるのは `log_usage_event` だけ。`security definer` で動くため、`search_path` を空にして public のテーブルを名前つきで参照している。返り値はなく、受け付けたかどうかも返さない。
- 集計関数（`usage_*`）は `anon` / `authenticated` から実行権限を外している（Supabase の SQL Editor か、シークレットキーからだけ呼べる）。

### プライバシーポリシー

`/privacy`（フッターからリンク）に、外部送信の送信先・送る情報・目的（Vercel Web Analytics と Supabase）、ブラウザに保存するもの、送信の止め方を載せている。送る中身を変えたら、`src/lib/privacy.ts` の一覧と最終更新日も直す。

### テスト

- `npm test`: 送信の判定（本番ドメイン・ボット除外・追跡拒否・送信を止める設定・二重送信防止）、ボタン・リンク・スイッチの動き、プライバシーポリシーのページのテスト。
- `supabase/tests/usage_events.test.sql`: 記録・まとめ・上限・権限・集計のテスト。CI（`test.yml` の `db` ジョブ）が、Supabase と同じく新しいテーブル・関数に匿名ロールの権限が自動で付く状態（`supabase/tests/supabase-roles.sql`）を作り、全マイグレーションを当ててから実行する。
