-- 利用価値の計測（README「利用価値の計測」参照）。
-- アクセス数ではなく、銘柄の選択・比較、レシピ詳細の閲覧、公式レシピへの外部リンク、
-- 「作ってみた」回答を、タブ単位のランダムなセッションIDで匿名に記録する。
--
-- 方針:
-- - 個人を特定できる情報は持たない。IPアドレス・User-Agent・Cookie・ログインIDは保存しない。
--   session_id はブラウザのタブを閉じると消える乱数（sessionStorage）で、遷移率の計算と
--   二重計測の防止にだけ使う。
-- - サイトからは log_usage_event() 経由でしか書けない。テーブルは誰からも直接読めない
--   （RLS有効・ポリシーなし）。集計は Supabase の SQL Editor から usage_* 関数で行う。
-- - data/*.json の同期対象ではない（scripts/data-tables.mjs に載せない）。
-- - 外部キーは張らない。data-sync がレシピや銘柄を消しても計測データが同期を止めないため。
--   IDの存在は記録時に関数で確かめる。

create table if not exists usage_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id uuid not null,
  event_type text not null check (
    event_type in (
      'session_start',
      'brand_view',
      'brand_select',
      'recipe_view',
      'outbound_click',
      'made_it'
    )
  ),
  brand_id uuid,
  recipe_id uuid,
  result text check (result in ('success', 'failure')),
  check ((event_type = 'made_it') = (result is not null))
);

comment on table usage_events is
  '利用価値の計測イベント（匿名）。READMEの「利用価値の計測」に定義がある';

-- 同じタブ（セッション）で同じ対象への同じ操作は1件だけ残す（連打・再読み込み・二重送信対策）
create unique index if not exists usage_events_once_per_session
  on usage_events (
    session_id,
    event_type,
    coalesce(brand_id, '00000000-0000-0000-0000-000000000000'::uuid),
    coalesce(recipe_id, '00000000-0000-0000-0000-000000000000'::uuid)
  );

create index if not exists usage_events_created_at_idx on usage_events (created_at);

alter table usage_events enable row level security;
-- Supabaseは新しいテーブル・連番に匿名ロールへの権限を自動で付けるので、明示的に外す
revoke all on usage_events from public, anon, authenticated;
revoke all on sequence usage_events_id_seq from public, anon, authenticated;

-- サイトから呼ぶ記録用の関数。不正な組み合わせ・存在しないID・上限超えは黙って捨てる
-- （エラーを返さない。計測の失敗でサイトの動作を変えないため）。
create or replace function log_usage_event(
  p_session_id uuid,
  p_event_type text,
  p_brand_id uuid default null,
  p_recipe_id uuid default null,
  p_result text default null
)
returns void
language plpgsql
security definer
-- 権限を持って動く関数なので、検索パスを空にして別スキーマの同名オブジェクトに乗っ取られないようにする
set search_path = ''
as $$
declare
  zero constant uuid := '00000000-0000-0000-0000-000000000000';
begin
  if p_session_id is null or p_session_id = zero or p_event_type is null then
    return;
  end if;

  -- イベントの種類ごとに、持ってよい項目を決める
  if p_event_type = 'session_start' then
    if p_brand_id is not null or p_recipe_id is not null or p_result is not null then
      return;
    end if;
  elsif p_event_type in ('brand_view', 'brand_select') then
    if p_brand_id is null or p_recipe_id is not null or p_result is not null then
      return;
    end if;
  elsif p_event_type in ('recipe_view', 'outbound_click') then
    if p_recipe_id is null or p_brand_id is not null or p_result is not null then
      return;
    end if;
  elsif p_event_type = 'made_it' then
    if p_recipe_id is null or p_brand_id is not null
      or p_result is null or p_result not in ('success', 'failure') then
      return;
    end if;
  else
    return;
  end if;

  if p_brand_id is not null
    and not exists (select 1 from public.flour_brands where id = p_brand_id) then
    return;
  end if;
  if p_recipe_id is not null
    and not exists (select 1 from public.recipes where id = p_recipe_id and status = 'published') then
    return;
  end if;

  -- 1セッションの上限（自動操作で1つのタブから大量に送られた分を捨てる）
  if (select count(*) from public.usage_events where session_id = p_session_id) >= 200 then
    return;
  end if;
  -- 全体の上限（公開キーで直接叩かれてもDBの容量を食い潰されないように）
  if (select count(*) from public.usage_events where created_at > pg_catalog.now() - interval '1 hour') >= 500 then
    return;
  end if;

  insert into public.usage_events (session_id, event_type, brand_id, recipe_id, result)
  values (p_session_id, p_event_type, p_brand_id, p_recipe_id, p_result)
  on conflict (
    session_id,
    event_type,
    coalesce(brand_id, '00000000-0000-0000-0000-000000000000'::uuid),
    coalesce(recipe_id, '00000000-0000-0000-0000-000000000000'::uuid)
  )
  -- 「作ってみた」だけは同じタブ内での答え直しを受け付ける（最後の答えを残す）
  do update set result = excluded.result, created_at = pg_catalog.now()
    where usage_events.event_type = 'made_it';
end;
$$;

revoke all on function log_usage_event(uuid, text, uuid, uuid, text) from public;
grant execute on function log_usage_event(uuid, text, uuid, uuid, text) to anon, authenticated;

-- ===== 集計（SQL Editor から実行する。サイトや匿名キーからは呼べない） =====

-- 全体の件数と遷移率。p_days = 7 または 28（直近 p_days 日）
create or replace function usage_summary(p_days integer)
returns table (step integer, metric text, sessions bigint, base_metric text, base bigint, rate_percent numeric)
language sql
stable
set search_path = public
as $$
  with ev as (
    select * from usage_events where created_at >= now() - make_interval(days => p_days)
  ),
  s as (
    select
      (select count(distinct session_id) from ev) as visits,
      (select count(distinct session_id) from ev
        where event_type in ('brand_view', 'brand_select')) as brand_used,
      (select count(*) from (
        select session_id from ev
        where event_type in ('brand_view', 'brand_select')
        group by session_id
        having count(distinct brand_id) >= 2
      ) t) as brand_compared,
      (select count(distinct session_id) from ev where event_type = 'recipe_view') as recipe_viewed,
      (select count(distinct session_id) from ev where event_type = 'outbound_click') as clicked,
      (select count(distinct session_id) from ev where event_type = 'made_it') as answered,
      (select count(*) from ev where event_type = 'made_it' and result = 'success') as success,
      (select count(*) from ev where event_type = 'made_it' and result = 'failure') as failure
  )
  select r.step, r.metric, r.n, r.base_metric, r.base,
    case when r.base > 0 then round(100.0 * r.n / r.base, 1) end
  from s, lateral (values
    (1, '訪問セッション', s.visits, null::text, null::bigint),
    (2, '銘柄を選んだ', s.brand_used, '訪問セッション', s.visits),
    (3, '銘柄を比べた（2銘柄以上）', s.brand_compared, '訪問セッション', s.visits),
    (4, 'レシピ詳細を見た', s.recipe_viewed, '訪問セッション', s.visits),
    (5, '公式レシピを開いた', s.clicked, 'レシピ詳細を見た', s.recipe_viewed),
    (6, '作ってみたに回答した', s.answered, '公式レシピを開いた', s.clicked),
    (7, '作ってみた：成功（回答数）', s.success, '成功＋失敗', s.success + s.failure),
    (8, '作ってみた：失敗（回答数）', s.failure, '成功＋失敗', s.success + s.failure)
  ) as r(step, metric, n, base_metric, base)
  order by r.step;
$$;

-- 銘柄別。選んだセッションのうち、同じセッションで公式レシピを開いた割合も出す
create or replace function usage_by_brand(p_days integer)
returns table (
  brand_id uuid,
  product_name text,
  detail_sessions bigint,
  filter_sessions bigint,
  used_sessions bigint,
  then_clicked_sessions bigint,
  click_rate_percent numeric
)
language sql
stable
set search_path = public
as $$
  with ev as (
    select * from usage_events where created_at >= now() - make_interval(days => p_days)
  ),
  clicked as (
    select distinct session_id from ev where event_type = 'outbound_click'
  ),
  b as (
    select
      ev.brand_id,
      count(distinct ev.session_id) filter (where ev.event_type = 'brand_view') as detail_sessions,
      count(distinct ev.session_id) filter (where ev.event_type = 'brand_select') as filter_sessions,
      count(distinct ev.session_id) as used_sessions,
      count(distinct ev.session_id) filter (where c.session_id is not null) as then_clicked_sessions
    from ev
    left join clicked c on c.session_id = ev.session_id
    where ev.event_type in ('brand_view', 'brand_select')
    group by ev.brand_id
  )
  select b.brand_id, fb.product_name, b.detail_sessions, b.filter_sessions, b.used_sessions,
    b.then_clicked_sessions,
    case when b.used_sessions > 0 then round(100.0 * b.then_clicked_sessions / b.used_sessions, 1) end
  from b
  left join flour_brands fb on fb.id = b.brand_id
  order by b.used_sessions desc, fb.product_name;
$$;

-- レシピ別。外部リンク率は「詳細を見て、そのレシピの公式レシピも開いた」セッションの割合
create or replace function usage_by_recipe(p_days integer)
returns table (
  recipe_id uuid,
  title text,
  detail_sessions bigint,
  clicked_sessions bigint,
  viewed_then_clicked_sessions bigint,
  click_rate_percent numeric,
  made_success bigint,
  made_failure bigint
)
language sql
stable
set search_path = public
as $$
  with ev as (
    select * from usage_events
    where created_at >= now() - make_interval(days => p_days) and recipe_id is not null
  ),
  r as (
    select
      ev.recipe_id,
      count(distinct ev.session_id) filter (where ev.event_type = 'recipe_view') as detail_sessions,
      count(distinct ev.session_id) filter (where ev.event_type = 'outbound_click') as clicked_sessions,
      count(distinct ev.session_id) filter (
        where ev.event_type = 'outbound_click'
          and exists (
            select 1 from ev v
            where v.session_id = ev.session_id
              and v.recipe_id = ev.recipe_id
              and v.event_type = 'recipe_view'
          )
      ) as viewed_then_clicked_sessions,
      count(*) filter (where ev.event_type = 'made_it' and ev.result = 'success') as made_success,
      count(*) filter (where ev.event_type = 'made_it' and ev.result = 'failure') as made_failure
    from ev
    group by ev.recipe_id
  )
  select r.recipe_id, rc.title, r.detail_sessions, r.clicked_sessions,
    r.viewed_then_clicked_sessions,
    case when r.detail_sessions > 0
      then round(100.0 * r.viewed_then_clicked_sessions / r.detail_sessions, 1) end,
    r.made_success, r.made_failure
  from r
  left join recipes rc on rc.id = r.recipe_id
  order by r.detail_sessions desc, r.clicked_sessions desc, rc.title;
$$;

revoke all on function usage_summary(integer) from public, anon, authenticated;
revoke all on function usage_by_brand(integer) from public, anon, authenticated;
revoke all on function usage_by_recipe(integer) from public, anon, authenticated;
