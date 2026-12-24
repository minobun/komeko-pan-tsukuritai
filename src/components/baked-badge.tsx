import { Tag } from "./tag";

/**
 * 運営者がそのレシピを実際に試したことを示すバッジ。
 * その事実は紐付けステータスではなく感想（reviews）の有無で表す（spec §4.4/§4.6）。
 */
export function BakedBadge() {
  return <Tag tone="quiet">運営者が試作済み</Tag>;
}
