/**
 * 計測の送信を止める設定（プライバシーポリシーのページのスイッチ）と、ブラウザの追跡拒否の信号。
 * 設定は localStorage に「止めた」印だけを置く。サーバーには送らない。
 * 読めない・書けないブラウザでは、設定なし（送信する）として扱う。
 */
import type { PrivacySignals } from "./usage-events";

export const USAGE_OPT_OUT_KEY = "komeko-usage-opt-out";
const CHANGE_EVENT = "komeko-usage-opt-out-change";

export function isUsageOptedOut(): boolean {
  try {
    return window.localStorage.getItem(USAGE_OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

export function setUsageOptedOut(optedOut: boolean): void {
  try {
    if (optedOut) {
      window.localStorage.setItem(USAGE_OPT_OUT_KEY, "1");
    } else {
      window.localStorage.removeItem(USAGE_OPT_OUT_KEY);
    }
  } catch {
    // 保存できないブラウザでは、この画面を開いているあいだだけ反映する
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** 設定の変更（同じタブ・ほかのタブ）を知らせる。useSyncExternalStore 用 */
export function subscribeUsageOptOut(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** 今のブラウザの状態から、送信を断っているかどうかを読む */
export function readPrivacySignals(): PrivacySignals {
  const nav = navigator as Navigator & {
    doNotTrack?: string | null;
    globalPrivacyControl?: boolean;
  };
  return {
    optedOut: isUsageOptedOut(),
    doNotTrack: nav.doNotTrack,
    globalPrivacyControl: nav.globalPrivacyControl,
  };
}
