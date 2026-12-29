/**
 * 利用価値の計測（README「利用価値の計測」）で送るイベントの型と、
 * 送るかどうかの判定・送る中身の組み立て。ここは純粋関数だけ置き、
 * ブラウザからの送信は usage-tracker.ts が行う。
 */

export type MadeItResult = "success" | "failure";

export type UsageEvent =
  | { type: "session_start" }
  | { type: "brand_view" | "brand_select"; brandId: string }
  | { type: "recipe_view" | "outbound_click"; recipeId: string }
  | { type: "made_it"; recipeId: string; result: MadeItResult };

/** 計測するのは本番ドメインだけ（プレビュー・ローカルの操作は数えない） */
export const TRACKED_HOSTS: readonly string[] = [
  "komeko-pan-tsukuritai.com",
  "www.komeko-pan-tsukuritai.com",
];

/** 検索エンジン・リンクプレビュー・計測ツールなど、人ではないアクセスのUser-Agent */
const BOT_USER_AGENT =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|python-requests|curl\/|wget/i;

/** 利用者が送信を断っているかどうか（サイトの設定と、ブラウザの追跡拒否の信号） */
export type PrivacySignals = {
  /** プライバシーポリシーのページで「送信しない」を選んだ */
  optedOut: boolean;
  doNotTrack: string | null | undefined;
  globalPrivacyControl: boolean | undefined;
};

/** ブラウザの追跡拒否（Global Privacy Control / Do Not Track）が有効か */
export function hasBrowserPrivacySignal(
  signals: Pick<PrivacySignals, "doNotTrack" | "globalPrivacyControl">,
): boolean {
  return (
    signals.globalPrivacyControl === true ||
    signals.doNotTrack === "1" ||
    signals.doNotTrack === "yes"
  );
}

/**
 * 計測（Vercel Web Analytics のページビューと、利用価値の計測の両方）を送ってよいか。
 * サイトの設定で断っている、またはブラウザが追跡拒否の信号を出しているなら送らない。
 */
export function isMeasurementAllowed(signals: PrivacySignals): boolean {
  return !signals.optedOut && !hasBrowserPrivacySignal(signals);
}

/** Vercel Web Analytics の beforeSend 用。送らないときは null を返すと、その1件は送られない */
export function filterAnalyticsEvent<T>(event: T, signals: PrivacySignals): T | null {
  return isMeasurementAllowed(signals) ? event : null;
}

/** 送るかどうかの判定に使う、ブラウザから読める値 */
export type BrowserSignals = PrivacySignals & {
  hostname: string;
  userAgent: string;
  /** 自動操作のブラウザなら true（navigator.webdriver） */
  webdriver: boolean;
};

export function shouldTrack(
  signals: BrowserSignals,
  hosts: readonly string[] = TRACKED_HOSTS,
): boolean {
  if (!hosts.includes(signals.hostname)) return false;
  if (signals.webdriver) return false;
  if (!signals.userAgent || BOT_USER_AGENT.test(signals.userAgent)) return false;
  return isMeasurementAllowed(signals);
}

/**
 * 同じタブで1回だけ送るためのキー。DB側も同じ単位で1件にまとめる。
 * 「作ってみた」は押し間違いの答え直しを送れるよう、結果もキーに含める
 * （DB側は同じレシピの最後の答えを残す）。
 */
export function usageEventKey(event: UsageEvent): string {
  switch (event.type) {
    case "session_start":
      return event.type;
    case "brand_view":
    case "brand_select":
      return `${event.type}:${event.brandId}`;
    case "recipe_view":
    case "outbound_click":
      return `${event.type}:${event.recipeId}`;
    case "made_it":
      return `${event.type}:${event.recipeId}:${event.result}`;
  }
}

/** log_usage_event（supabase/migrations/20261228160000_usage_events.sql）の引数 */
export function toRpcBody(sessionId: string, event: UsageEvent) {
  return {
    p_session_id: sessionId,
    p_event_type: event.type,
    p_brand_id: "brandId" in event ? event.brandId : null,
    p_recipe_id: "recipeId" in event ? event.recipeId : null,
    p_result: event.type === "made_it" ? event.result : null,
  };
}

export function buildRpcUrl(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/rpc/log_usage_event`;
}
