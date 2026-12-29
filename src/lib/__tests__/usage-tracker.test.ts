import { describe, expect, it, vi } from "vitest";
import type { BrowserSignals } from "../usage-events";
import { createUsageTracker, trackUsage, type TrackerDeps } from "../usage-tracker";

const human: BrowserSignals = {
  hostname: "komeko-pan-tsukuritai.com",
  userAgent: "Mozilla/5.0 (iPhone) Safari/604.1",
  webdriver: false,
  optedOut: false,
  doNotTrack: null,
  globalPrivacyControl: undefined,
};

function setup(overrides: Partial<TrackerDeps> = {}) {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
  const fetch = vi.fn().mockResolvedValue({ ok: true });
  const tasks: Array<() => void> = [];
  let n = 0;
  const deps: TrackerDeps = {
    signals: () => human,
    storage,
    fetch,
    randomUUID: () => `uuid-${++n}`,
    supabaseUrl: "https://example.supabase.co",
    anonKey: "sb_publishable_test",
    schedule: (task) => tasks.push(task),
    ...overrides,
  };
  const runScheduled = () => {
    while (tasks.length > 0) tasks.shift()?.();
  };
  return { track: createUsageTracker(deps), fetch, runScheduled, store };
}

function sentBodies(fetch: ReturnType<typeof vi.fn>) {
  return fetch.mock.calls.map(([, init]) => JSON.parse((init as RequestInit).body as string));
}

describe("createUsageTracker", () => {
  it("送信は後回しにし、記録関数へ公開キーだけを付けて送る", () => {
    const { track, fetch, runScheduled } = setup();
    track({ type: "recipe_view", recipeId: "r1" });
    expect(fetch).not.toHaveBeenCalled();

    runScheduled();
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://example.supabase.co/rest/v1/rpc/log_usage_event");
    expect(init).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: "sb_publishable_test" },
    });
    expect((init as RequestInit).headers).not.toHaveProperty("Authorization");
    expect(sentBodies(fetch)[0]).toEqual({
      p_session_id: "uuid-1",
      p_event_type: "recipe_view",
      p_brand_id: null,
      p_recipe_id: "r1",
      p_result: null,
    });
  });

  it("同じタブで同じ操作は1回だけ送る（連打・再読み込み対策）", () => {
    const { track, fetch, runScheduled } = setup();
    track({ type: "outbound_click", recipeId: "r1" });
    track({ type: "outbound_click", recipeId: "r1" });
    track({ type: "outbound_click", recipeId: "r1" });
    runScheduled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("同じタブの操作は同じセッションIDで送る", () => {
    const { track, fetch, runScheduled } = setup();
    track({ type: "session_start" });
    track({ type: "brand_view", brandId: "b1" });
    track({ type: "made_it", recipeId: "r1", result: "failure" });
    track({ type: "made_it", recipeId: "r1", result: "success" });
    runScheduled();
    const bodies = sentBodies(fetch);
    expect(bodies).toHaveLength(4);
    expect(new Set(bodies.map((b) => b.p_session_id))).toEqual(new Set(["uuid-1"]));
  });

  it("本番以外・ボットなど送らない条件のときは、セッションIDも作らない", () => {
    const { track, fetch, runScheduled, store } = setup({
      signals: () => ({ ...human, hostname: "localhost" }),
    });
    track({ type: "session_start" });
    runScheduled();
    expect(fetch).not.toHaveBeenCalled();
    expect(store.size).toBe(0);
  });

  it("SupabaseのURLやキーがないときは送らない", () => {
    const a = setup({ supabaseUrl: undefined });
    a.track({ type: "session_start" });
    a.runScheduled();
    expect(a.fetch).not.toHaveBeenCalled();

    const b = setup({ anonKey: "" });
    b.track({ type: "session_start" });
    b.runScheduled();
    expect(b.fetch).not.toHaveBeenCalled();
  });

  it("送信が失敗してもエラーを外に出さない", async () => {
    const rejected = setup({ fetch: vi.fn().mockRejectedValue(new Error("network")) });
    expect(() => {
      rejected.track({ type: "session_start" });
      rejected.runScheduled();
    }).not.toThrow();
    await Promise.resolve();

    const thrown = setup({
      fetch: vi.fn(() => {
        throw new Error("blocked");
      }),
    });
    expect(() => {
      thrown.track({ type: "session_start" });
      thrown.runScheduled();
    }).not.toThrow();
  });

  it("保存領域や乱数が使えないブラウザでもエラーを外に出さず、送らない", () => {
    const brokenStorage = setup({
      storage: {
        getItem: () => {
          throw new Error("denied");
        },
        setItem: () => {
          throw new Error("denied");
        },
      },
    });
    expect(() => brokenStorage.track({ type: "session_start" })).not.toThrow();
    brokenStorage.runScheduled();
    expect(brokenStorage.fetch).not.toHaveBeenCalled();

    const noUuid = setup({
      randomUUID: () => {
        throw new Error("unsupported");
      },
    });
    expect(() => noUuid.track({ type: "session_start" })).not.toThrow();
    noUuid.runScheduled();
    expect(noUuid.fetch).not.toHaveBeenCalled();
  });
});

describe("trackUsage", () => {
  it("テスト環境（本番ドメインではない）では何もせず、エラーも出さない", () => {
    expect(() => trackUsage({ type: "session_start" })).not.toThrow();
    expect(window.sessionStorage.getItem("komeko-usage-session")).toBeNull();
  });
});
