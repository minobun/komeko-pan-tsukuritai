import type { ReactNode } from "react";

/**
 * 画面内の小さなラベル（バッジ）の共通見た目。
 * 色を増やすと画面が騒がしくなるため、トーンは3つに絞る。
 * - neutral: 属性（パン種別・グルテンフリー・サイリウムなし など）
 * - quiet:   根拠・確認状況（レシピに銘柄記載・運営者が試作済み など）
 * - notice:  注意が必要なもの（廃番）だけ
 */
export type TagTone = "neutral" | "quiet" | "notice";

const TONE_CLASS: Record<TagTone, string> = {
  neutral: "bg-stone-100 text-stone-700",
  quiet: "border border-stone-200 bg-white text-stone-500",
  notice: "border border-red-200 bg-white text-red-700",
};

export function Tag({
  tone = "neutral",
  children,
}: {
  tone?: TagTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  );
}
