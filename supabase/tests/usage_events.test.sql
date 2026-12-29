-- usage_events（利用価値の計測）のテスト。マイグレーションを当てたまっさらなDBで実行する。
-- 失敗すると例外で止まる。CI（.github/workflows/test.yml の db ジョブ）が実行する。
-- 手元での実行例: psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/usage_events.test.sql
begin;

insert into makers (id, name) values ('10000000-0000-0000-0000-000000000001', 'テストメーカー');
insert into flour_brands (id, product_name, maker_id) values
  ('20000000-0000-0000-0000-000000000001', '銘柄A', '10000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002', '銘柄B', '10000000-0000-0000-0000-000000000001');
insert into recipes (id, title, url, site_name, author_name, bread_type_id, status)
select '30000000-0000-0000-0000-000000000001', 'レシピ1', 'https://example.com/1', 'テスト', 'テスト', id, 'published'
from bread_types limit 1;
insert into recipes (id, title, url, site_name, author_name, bread_type_id, status)
select '30000000-0000-0000-0000-000000000002', '非公開レシピ', 'https://example.com/2', 'テスト', 'テスト', id, 'hidden'
from bread_types limit 1;

do $$
declare
  s1 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  s2 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000002';
  b1 constant uuid := '20000000-0000-0000-0000-000000000001';
  b2 constant uuid := '20000000-0000-0000-0000-000000000002';
  r1 constant uuid := '30000000-0000-0000-0000-000000000001';
  r_hidden constant uuid := '30000000-0000-0000-0000-000000000002';
  n bigint;
  rec record;
begin
  -- セッション1: 訪問 → 2銘柄を見る → レシピ詳細 → 公式レシピ → 失敗と回答し、成功に答え直す
  perform log_usage_event(s1, 'session_start');
  perform log_usage_event(s1, 'brand_view', b1);
  perform log_usage_event(s1, 'brand_select', b2);
  perform log_usage_event(s1, 'recipe_view', null, r1);
  perform log_usage_event(s1, 'outbound_click', null, r1);
  perform log_usage_event(s1, 'made_it', null, r1, 'failure');
  perform log_usage_event(s1, 'made_it', null, r1, 'success');

  -- 連打・再読み込みは1件にまとまる
  perform log_usage_event(s1, 'recipe_view', null, r1);
  perform log_usage_event(s1, 'outbound_click', null, r1);
  perform log_usage_event(s1, 'brand_view', b1);

  -- セッション2: 訪問してレシピ詳細を見るだけ
  perform log_usage_event(s2, 'session_start');
  perform log_usage_event(s2, 'recipe_view', null, r1);

  -- 捨てられるもの（エラーにはならない）
  perform log_usage_event(s2, 'unknown_type');
  perform log_usage_event(s2, 'brand_view');                       -- 銘柄IDなし
  perform log_usage_event(s2, 'brand_view', null, r1);             -- 種類と項目の組み合わせ違い
  perform log_usage_event(s2, 'recipe_view', null, r_hidden);      -- 公開していないレシピ
  perform log_usage_event(s2, 'recipe_view', null, gen_random_uuid()); -- 存在しないレシピ
  perform log_usage_event(s2, 'made_it', null, r1);                -- 結果なし
  perform log_usage_event(s2, 'made_it', null, r1, 'maybe');       -- 結果の値が不正
  perform log_usage_event(null, 'session_start');                  -- セッションIDなし
  perform log_usage_event('00000000-0000-0000-0000-000000000000', 'session_start');

  select count(*) into n from usage_events;
  if n <> 8 then raise exception 'expected 8 events, got %', n; end if;

  select count(*) into n from usage_events where event_type = 'made_it' and result = 'success';
  if n <> 1 then raise exception 'made_it should keep the last answer, got % success rows', n; end if;

  -- 全体の集計
  for rec in select * from usage_summary(7) loop
    if (rec.step = 1 and rec.sessions <> 2)
      or (rec.step = 2 and (rec.sessions <> 1 or rec.rate_percent <> 50.0))
      or (rec.step = 3 and rec.sessions <> 1)
      or (rec.step = 4 and (rec.sessions <> 2 or rec.rate_percent <> 100.0))
      or (rec.step = 5 and (rec.sessions <> 1 or rec.base <> 2 or rec.rate_percent <> 50.0))
      or (rec.step = 6 and (rec.sessions <> 1 or rec.rate_percent <> 100.0))
      or (rec.step = 7 and rec.sessions <> 1)
      or (rec.step = 8 and rec.sessions <> 0) then
      raise exception 'usage_summary step % unexpected: %', rec.step, rec;
    end if;
  end loop;

  -- 銘柄別
  select * into rec from usage_by_brand(28) where brand_id = b1;
  if rec.detail_sessions <> 1 or rec.filter_sessions <> 0 or rec.then_clicked_sessions <> 1
    or rec.click_rate_percent <> 100.0 or rec.product_name <> '銘柄A' then
    raise exception 'usage_by_brand b1 unexpected: %', rec;
  end if;
  select * into rec from usage_by_brand(28) where brand_id = b2;
  if rec.filter_sessions <> 1 or rec.detail_sessions <> 0 then
    raise exception 'usage_by_brand b2 unexpected: %', rec;
  end if;

  -- レシピ別
  select * into rec from usage_by_recipe(28) where recipe_id = r1;
  if rec.detail_sessions <> 2 or rec.clicked_sessions <> 1 or rec.viewed_then_clicked_sessions <> 1
    or rec.click_rate_percent <> 50.0 or rec.made_success <> 1 or rec.made_failure <> 0 then
    raise exception 'usage_by_recipe r1 unexpected: %', rec;
  end if;

  -- 期間外は数えない
  update usage_events set created_at = now() - interval '10 days' where session_id = s2;
  select sessions into n from usage_summary(7) where step = 1;
  if n <> 1 then raise exception '7-day window should exclude old sessions, got %', n; end if;
  select sessions into n from usage_summary(28) where step = 1;
  if n <> 2 then raise exception '28-day window should include both sessions, got %', n; end if;

  -- 1セッションの上限
  for i in 1..250 loop
    perform log_usage_event('bbbbbbbb-0000-0000-0000-000000000001', 'session_start');
  end loop;
  select count(*) into n from usage_events where session_id = 'bbbbbbbb-0000-0000-0000-000000000001';
  if n <> 1 then raise exception 'repeated session_start should stay 1, got %', n; end if;

  -- 全体の上限（1時間500件）を超えた分は捨てる
  delete from usage_events;
  for i in 1..520 loop
    perform log_usage_event(gen_random_uuid(), 'session_start');
  end loop;
  select count(*) into n from usage_events;
  if n <> 500 then raise exception 'hourly global cap should keep 500 rows, got %', n; end if;
  delete from usage_events;

  raise notice 'usage_events tests passed';
end $$;

-- 匿名ロールは記録はできるが、読むことも集計関数を呼ぶこともできない
set local role anon;
select log_usage_event('cccccccc-0000-0000-0000-000000000001', 'session_start');
do $$
begin
  begin
    perform count(*) from usage_events;
    raise exception 'anon must not read usage_events';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from usage_summary(7);
    raise exception 'anon must not call usage_summary';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into usage_events (session_id, event_type) values (gen_random_uuid(), 'session_start');
    raise exception 'anon must not insert into usage_events directly';
  exception when insufficient_privilege then null;
  end;
  begin
    update usage_events set result = 'success';
    raise exception 'anon must not update usage_events';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from usage_events;
    raise exception 'anon must not delete usage_events';
  exception when insufficient_privilege then null;
  end;
  begin
    perform nextval('usage_events_id_seq');
    raise exception 'anon must not use the id sequence';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from usage_by_brand(7);
    raise exception 'anon must not call usage_by_brand';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from usage_by_recipe(7);
    raise exception 'anon must not call usage_by_recipe';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 記録用の関数は、呼び出し側の検索パスに関係なく public のテーブルに書く
do $$
declare
  p record;
begin
  select prosecdef, proconfig into p from pg_proc where proname = 'log_usage_event';
  if not p.prosecdef or p.proconfig is null or not ('search_path=""' = any (p.proconfig)) then
    raise exception 'log_usage_event must be security definer with an empty search_path: %', p;
  end if;
end $$;
reset role;

rollback;
