"use client";

// プライバシーポリシーのページの「利用状況の送信」スイッチ。
// 選んだ設定はこのブラウザの localStorage にだけ残る（サーバーには送らない）。

import { useSyncExternalStore } from "react";
import {
  isUsageOptedOut,
  setUsageOptedOut,
  subscribeUsageOptOut,
} from "@/lib/usage-consent";
import { hasBrowserPrivacySignal } from "@/lib/usage-events";

function readBrowserSignal(): boolean {
  const nav = navigator as Navigator & {
    doNotTrack?: string | null;
    globalPrivacyControl?: boolean;
  };
  return hasBrowserPrivacySignal({
    doNotTrack: nav.doNotTrack,
    globalPrivacyControl: nav.globalPrivacyControl,
  });
}

const noopSubscribe = () => () => {};

export function UsageOptOutToggle() {
  const optedOut = useSyncExternalStore(subscribeUsageOptOut, isUsageOptedOut, () => false);
  const browserSignal = useSyncExternalStore(noopSubscribe, readBrowserSignal, () => false);

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4">
      <label className="flex items-center gap-3 text-sm font-medium text-stone-800">
        <input
          type="checkbox"
          className="size-5 accent-amber-800"
          checked={!optedOut && !browserSignal}
          disabled={browserSignal}
          onChange={(e) => setUsageOptedOut(!e.target.checked)}
        />
        利用状況を送信する
      </label>
      <p role="status" className="mt-2 text-xs leading-relaxed text-stone-500">
        {browserSignal
          ? "お使いのブラウザで追跡拒否（Global Privacy Control または Do Not Track）が有効なため、この設定にかかわらず送信していません。"
          : optedOut
            ? "送信しません。この設定はこのブラウザにだけ保存され、ほかの端末やブラウザには引き継がれません。"
            : "オンのあいだ、上の表のアクセス解析と利用状況の計測を送信します。外すと、このブラウザからは送信しません。"}
      </p>
    </div>
  );
}
