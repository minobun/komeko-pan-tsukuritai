-- CIのまっさらなPostgreSQLを、権限の面でSupabaseに近づける（テスト用。本番DBには当てない）。
-- Supabaseは public スキーマに作ったテーブル・関数・連番に anon / authenticated へ権限を自動で付ける。
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
