"use client";

// 公式レシピ（外部サイト）へのリンク。押されたことだけを計測する（README「利用価値の計測」）。
// 普通のリンクなので、計測が動かなくてもレシピは開ける。
// 「開いた」であって「作れた」ではない。作れたかは「作ってみた？」で別に数える。

import type { ReactNode } from "react";
import { trackUsage } from "@/lib/usage-tracker";

type Props = {
  recipeId: string;
  href: string;
  className?: string;
  children: ReactNode;
};

export function OutboundRecipeLink({ recipeId, href, className, children }: Props) {
  const track = () => trackUsage({ type: "outbound_click", recipeId });
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={track}
      // 中ボタンで新しいタブに開いたときも数える
      onAuxClick={(e) => {
        if (e.button === 1) track();
      }}
    >
      {children}
    </a>
  );
}
