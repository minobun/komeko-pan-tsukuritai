import type { SpecifiedFlourSource } from "@/lib/types";
import { Tag } from "./tag";

/** 値の追加はこの定義への追記だけで済ませる（spec §4.5） */
const SOURCE_LABELS: Record<SpecifiedFlourSource, string> = {
  text: "レシピに銘柄記載",
  visual: "写真から銘柄確認",
};

/**
 * レシピ記載の米粉の、記載根拠バッジ（spec §2: 検証レベルの明示が差別化要素）。
 * 「実食したか」は感想の有無で表すため、ここでは扱わない（BakedBadge）。
 */
export function SpecifiedFlourBadge({
  source,
}: {
  source: SpecifiedFlourSource;
}) {
  return <Tag tone="quiet">{SOURCE_LABELS[source]}</Tag>;
}
