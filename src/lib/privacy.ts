// プライバシーポリシー（/privacy）に載せる外部送信の一覧と最終更新日。
// README「利用価値の計測」と食い違わないようにする。

/** 最終更新日。内容を変えたら更新する */
export const PRIVACY_UPDATED_AT = "2026年12月29日";

/** 外部送信の一覧（送信先・送る情報・目的） */
export const EXTERNAL_TRANSMISSIONS = [
  {
    service: "Vercel Web Analytics（Vercel Inc.）",
    data: "閲覧したページのURL、参照元のページ、国・地域、端末の種類・OS・ブラウザの種類、時刻",
    purpose: "ページごとのアクセス数を集計するため",
  },
  {
    service: "Supabase（Supabase Inc.）",
    data: "操作の種類（銘柄・レシピの詳細を開いた、銘柄で絞り込んだ、公式レシピのリンクを押した、「作ってみた？」の回答）、対象の銘柄・レシピのID、回答の結果、時刻、タブごとの乱数ID",
    purpose: "掲載している情報が米粉パン作りに使われているかを集計し、サイトの改善に使うため",
  },
] as const;
