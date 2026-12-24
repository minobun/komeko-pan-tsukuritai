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
