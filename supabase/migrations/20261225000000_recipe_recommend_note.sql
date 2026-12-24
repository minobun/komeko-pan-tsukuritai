-- 運営者のおすすめレシピ。値があるレシピをトップの「運営者のおすすめ」に出す。
-- 中身は運営者の一言（なぜおすすめか）。null はおすすめではない。
alter table recipes add column if not exists recommend_note text;

comment on column recipes.recommend_note is
  '運営者のおすすめの一言。null でなければトップの「運営者のおすすめ」に表示する';
