import { afterEach, describe, expect, it, vi } from "vitest";
import {
  USAGE_OPT_OUT_KEY,
  isUsageOptedOut,
  readPrivacySignals,
  setUsageOptedOut,
  subscribeUsageOptOut,
} from "../usage-consent";

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("送信を止める設定（usage-consent）", () => {
  it("何も選んでいなければ送信する（止めていない）", () => {
    expect(isUsageOptedOut()).toBe(false);
    expect(readPrivacySignals().optedOut).toBe(false);
  });

  it("止めるとこのブラウザに印だけを残し、戻すと印を消す", () => {
    setUsageOptedOut(true);
    expect(window.localStorage.getItem(USAGE_OPT_OUT_KEY)).toBe("1");
    expect(isUsageOptedOut()).toBe(true);
    expect(readPrivacySignals().optedOut).toBe(true);

    setUsageOptedOut(false);
    expect(window.localStorage.getItem(USAGE_OPT_OUT_KEY)).toBeNull();
    expect(isUsageOptedOut()).toBe(false);
  });

  it("切り替えると購読している画面に知らせる", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeUsageOptOut(onChange);
    setUsageOptedOut(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    unsubscribe();
    setUsageOptedOut(false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("保存領域が使えないブラウザでもエラーを出さない", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(isUsageOptedOut()).toBe(false);
    expect(() => setUsageOptedOut(true)).not.toThrow();
  });
});
