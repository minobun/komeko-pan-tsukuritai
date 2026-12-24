-- 銘柄の販売状況に「不明」を持てるようにする
-- is_discontinued: true = 廃番, false = 販売中, null = 販売状況不明
-- 調べても販売状況が分からない銘柄を、誤って「廃番」と表示しないため

alter table flour_brands
  alter column is_discontinued drop not null;

comment on column flour_brands.is_discontinued is
  'true = 廃番, false = 販売中, null = 販売状況不明';
