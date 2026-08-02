-- Issue #114: 感想（reviews）に「実際に焼いたときの写真」を追加する

alter table reviews
  add column image_url text;
