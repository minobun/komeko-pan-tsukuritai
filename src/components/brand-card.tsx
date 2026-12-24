import Link from "next/link";
import { getMakerName, type FlourBrand } from "@/lib/types";
import { BrandImage } from "./brand-image";
import { Tag, TagGroup } from "./tag";

export function BrandChips({ brand }: { brand: FlourBrand }) {
  return (
    // 成分・用途と、販売状況とで行を分ける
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

export function BrandCard({ brand }: { brand: FlourBrand }) {
  return (
    <Link
      href={`/brands/${brand.id}`}
      className="flex h-full flex-col rounded-lg border border-amber-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <BrandImage
        brand={brand}
        className="mb-3 h-32 w-full rounded-md border border-stone-100"
      />
      <p className="text-xs text-stone-500">{getMakerName(brand)}</p>
      <h3 className="mt-0.5 font-semibold leading-snug text-stone-900">
        {brand.product_name}
      </h3>
      <div className="mt-3">
        <BrandChips brand={brand} />
      </div>
    </Link>
  );
}
