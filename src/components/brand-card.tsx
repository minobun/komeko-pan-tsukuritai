import type { FlourBrand } from "@/lib/types";
import { Tag, TagGroup } from "./tag";

/** 銘柄のラベル。成分・用途と、販売状況とで行を分ける */
export function BrandChips({ brand }: { brand: FlourBrand }) {
  return (
    <div className="space-y-1.5">
      <TagGroup label="成分">
        <Tag>{brand.has_gluten ? "グルテン入り" : "グルテンフリー"}</Tag>
        {brand.has_psyllium && <Tag>サイリウム配合</Tag>}
        {brand.is_bread_use && <Tag>製パン用</Tag>}
      </TagGroup>
      <TagGroup label="販売">
        {brand.is_discontinued === true && <Tag tone="notice">廃番</Tag>}
        {brand.is_discontinued === null && (
          <Tag tone="quiet">販売状況不明</Tag>
        )}
      </TagGroup>
    </div>
  );
}
