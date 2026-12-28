"use client";

// 利用価値の計測（README「利用価値の計測」）。表示されたときに1回だけ送り、何も描画しない。
// サーバーコンポーネントのページからそのまま置ける。

import { useEffect } from "react";
import { usageEventKey, type UsageEvent } from "@/lib/usage-events";
import { trackUsage } from "@/lib/usage-tracker";

export function TrackUsage({ event }: { event: UsageEvent }) {
  const key = usageEventKey(event);
  useEffect(() => {
    trackUsage(event);
    // 送る中身はキーで決まるので、キーが変わったときだけ送り直す
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
