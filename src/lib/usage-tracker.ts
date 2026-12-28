/**
 * 利用価値の計測をブラウザから送る（README「利用価値の計測」）。
 *
 * - 送信は表示の後回しにし、結果を待たない。失敗はすべて捨てる。
 *   計測が止まっても、ページの表示やリンクの動きは変わらない。
 * - Vercelのサーバー関数は通さず、Supabaseの log_usage_event を直接呼ぶ。
 * - セッションIDはタブごとの乱数（sessionStorage）。タブを閉じると消える。
 */
import { env } from "./env";
import {
  buildRpcUrl,
  shouldTrack,
  toRpcBody,
  usageEventKey,
  type BrowserSignals,
  type UsageEvent,
} from "./usage-events";

const SESSION_KEY = "komeko-usage-session";
const SENT_KEY = "komeko-usage-sent";
/** 送信済みキーを覚えておく数の上限（sessionStorageを膨らませない） */
const MAX_SENT_KEYS = 200;

type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

export type TrackerDeps = {
  signals: () => BrowserSignals;
  storage: KeyValueStorage | null;
  fetch: (url: string, init: RequestInit) => Promise<unknown>;
  randomUUID: () => string;
  supabaseUrl: string | undefined;
  anonKey: string | undefined;
  /** 送信を後回しにする（ブラウザではアイドル時） */
  schedule: (task: () => void) => void;
};

function getSessionId(
  storage: KeyValueStorage,
  randomUUID: () => string,
): string {
  const existing = storage.getItem(SESSION_KEY);
  if (existing) return existing;
  const created = randomUUID();
  storage.setItem(SESSION_KEY, created);
  return created;
}

function readSentKeys(storage: KeyValueStorage): string[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(SENT_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((k) => typeof k === "string") : [];
  } catch {
    return [];
  }
}

export function createUsageTracker(deps: TrackerDeps) {
  return function track(event: UsageEvent): void {
    try {
      const { supabaseUrl, anonKey, storage } = deps;
      if (!supabaseUrl || !anonKey || !storage) return;
      if (!shouldTrack(deps.signals())) return;

      // 同じタブで同じ操作は1回だけ送る（連打・再読み込み・画面の再描画対策）
      const key = usageEventKey(event);
      const sent = readSentKeys(storage);
      if (sent.includes(key)) return;
      const sessionId = getSessionId(storage, deps.randomUUID);
      storage.setItem(
        SENT_KEY,
        JSON.stringify([...sent, key].slice(-MAX_SENT_KEYS)),
      );

      const body = JSON.stringify(toRpcBody(sessionId, event));
      deps.schedule(() => {
        try {
          deps
            .fetch(buildRpcUrl(supabaseUrl), {
              method: "POST",
              // 新しい公開キー（sb_publishable_）はJWTではないので apikey ヘッダーだけで送る
              headers: { "Content-Type": "application/json", apikey: anonKey },
              body,
            })
            .catch(() => {});
        } catch {
          // 計測の失敗はサイトの動作に影響させない
        }
      });
    } catch {
      // sessionStorageが使えない（プライベートモード等）場合も含めて黙って諦める
    }
  };
}

function getSessionStorage(): KeyValueStorage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function scheduleWhenIdle(task: () => void): void {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(task, { timeout: 3000 });
  } else {
    window.setTimeout(task, 0);
  }
}

let browserTracker: ((event: UsageEvent) => void) | null = null;

/** 計測を1件送る。サーバー側やテスト環境では何もしない */
export function trackUsage(event: UsageEvent): void {
  if (typeof window === "undefined") return;
  try {
    browserTracker ??= createUsageTracker({
      signals: () => ({
        hostname: window.location.hostname,
        userAgent: navigator.userAgent,
        webdriver: navigator.webdriver === true,
        doNotTrack: (navigator as Navigator & { doNotTrack?: string | null })
          .doNotTrack,
        globalPrivacyControl: (
          navigator as Navigator & { globalPrivacyControl?: boolean }
        ).globalPrivacyControl,
      }),
      storage: getSessionStorage(),
      fetch: (url, init) => window.fetch(url, init),
      randomUUID: () => window.crypto.randomUUID(),
      supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      schedule: scheduleWhenIdle,
    });
    browserTracker(event);
  } catch {
    // 何があってもページの動作は止めない
  }
}
