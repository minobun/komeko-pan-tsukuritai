"use client";

// Vercel Web Analytics（ページビュー）。プライバシーポリシーのページで送信を止めた人と、
// ブラウザが追跡拒否（GPC / Do Not Track）を出している人の分は送らない。
// beforeSend は関数なので、サーバーコンポーネントのレイアウトから渡せずここで包む。

import { Analytics } from "@vercel/analytics/next";
import { readPrivacySignals } from "@/lib/usage-consent";
import { filterAnalyticsEvent } from "@/lib/usage-events";

export function SiteAnalytics() {
  return (
    <Analytics beforeSend={(event) => filterAnalyticsEvent(event, readPrivacySignals())} />
  );
}
