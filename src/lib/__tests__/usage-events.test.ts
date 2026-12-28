import { describe, expect, it } from "vitest";
import {
  buildRpcUrl,
  filterAnalyticsEvent,
  isMeasurementAllowed,
  shouldTrack,
  toRpcBody,
  usageEventKey,
  type BrowserSignals,
} from "../usage-events";

const human: BrowserSignals = {
  hostname: "komeko-pan-tsukuritai.com",
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  webdriver: false,
  optedOut: false,
  doNotTrack: null,
  globalPrivacyControl: undefined,
};

describe("shouldTrack", () => {
  it("本番ドメインを普通のブラウザで開いたときだけ送る", () => {
    expect(shouldTrack(human)).toBe(true);
    expect(shouldTrack({ ...human, hostname: "www.komeko-pan-tsukuritai.com" })).toBe(true);
  });

  it.each([
    "komeko-pan-tsukuritai.vercel.app",
    "komeko-pan-tsukuritai-git-feature-minobun.vercel.app",
    "localhost",
  ])("本番以外（%s）では送らない", (hostname) => {
    expect(shouldTrack({ ...human, hostname })).toBe(false);
  });

  it.each([
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 Chrome-Lighthouse",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "curl/8.5.0",
    "",
  ])("ボット・ツール（%s）からは送らない", (userAgent) => {
    expect(shouldTrack({ ...human, userAgent })).toBe(false);
  });

  it("自動操作のブラウザからは送らない", () => {
    expect(shouldTrack({ ...human, webdriver: true })).toBe(false);
  });

  it("Do Not Track / Global Privacy Control が有効なら送らない", () => {
    expect(shouldTrack({ ...human, doNotTrack: "1" })).toBe(false);
    expect(shouldTrack({ ...human, globalPrivacyControl: true })).toBe(false);
    expect(shouldTrack({ ...human, doNotTrack: "0", globalPrivacyControl: false })).toBe(true);
  });
});

describe("送信を止める設定", () => {
  const none = { optedOut: false, doNotTrack: null, globalPrivacyControl: undefined };

  it("設定で止めた人・ブラウザが追跡拒否を出している人には送らない", () => {
    expect(isMeasurementAllowed(none)).toBe(true);
    expect(isMeasurementAllowed({ ...none, optedOut: true })).toBe(false);
    expect(isMeasurementAllowed({ ...none, globalPrivacyControl: true })).toBe(false);
    expect(isMeasurementAllowed({ ...none, doNotTrack: "1" })).toBe(false);
  });

  it("本番ドメインの普通のブラウザでも、設定で止めていれば利用状況を送らない", () => {
    expect(shouldTrack({ ...human, optedOut: true })).toBe(false);
  });

  it("Vercel Web Analytics のページビューも、止めていれば送らない（null を返す）", () => {
    const event = { type: "pageview" as const, url: "https://komeko-pan-tsukuritai.com/" };
    expect(filterAnalyticsEvent(event, none)).toBe(event);
    expect(filterAnalyticsEvent(event, { ...none, optedOut: true })).toBeNull();
    expect(filterAnalyticsEvent(event, { ...none, globalPrivacyControl: true })).toBeNull();
  });
});

describe("usageEventKey", () => {
  it("同じ操作・同じ対象は同じキーになる（同じタブで1回だけ送る単位）", () => {
    expect(usageEventKey({ type: "recipe_view", recipeId: "r1" })).toBe(
      usageEventKey({ type: "recipe_view", recipeId: "r1" }),
    );
  });

  it("操作の種類・対象が違えば別のキーになる", () => {
    const keys = [
      usageEventKey({ type: "session_start" }),
      usageEventKey({ type: "brand_view", brandId: "b1" }),
      usageEventKey({ type: "brand_select", brandId: "b1" }),
      usageEventKey({ type: "brand_view", brandId: "b2" }),
      usageEventKey({ type: "recipe_view", recipeId: "r1" }),
      usageEventKey({ type: "outbound_click", recipeId: "r1" }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("作ってみたは答え直しを送れるよう、結果ごとに別のキーにする", () => {
    expect(usageEventKey({ type: "made_it", recipeId: "r1", result: "success" })).not.toBe(
      usageEventKey({ type: "made_it", recipeId: "r1", result: "failure" }),
    );
  });
});

describe("toRpcBody", () => {
  it("log_usage_event の引数の形にする", () => {
    expect(toRpcBody("s1", { type: "session_start" })).toEqual({
      p_session_id: "s1",
      p_event_type: "session_start",
      p_brand_id: null,
      p_recipe_id: null,
      p_result: null,
    });
    expect(toRpcBody("s1", { type: "brand_select", brandId: "b1" })).toMatchObject({
      p_event_type: "brand_select",
      p_brand_id: "b1",
      p_recipe_id: null,
    });
    expect(toRpcBody("s1", { type: "outbound_click", recipeId: "r1" })).toMatchObject({
      p_event_type: "outbound_click",
      p_brand_id: null,
      p_recipe_id: "r1",
      p_result: null,
    });
    expect(
      toRpcBody("s1", { type: "made_it", recipeId: "r1", result: "failure" }),
    ).toMatchObject({ p_event_type: "made_it", p_recipe_id: "r1", p_result: "failure" });
  });
});

describe("buildRpcUrl", () => {
  it("SupabaseのURLから記録関数のURLを作る（末尾のスラッシュは無視）", () => {
    expect(buildRpcUrl("https://abc.supabase.co/")).toBe(
      "https://abc.supabase.co/rest/v1/rpc/log_usage_event",
    );
  });
});
