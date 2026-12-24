import Link from "next/link";
import { getMakerName, type FlourBrand } from "@/lib/types";
import { BrandImage } from "./brand-image";
import { Tag } from "./tag";

export function BrandChips({ brand }: { brand: FlourBrand }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <Tag>{brand.has_gluten ? "グルテン入り" : "グルテンフリー"}</Tag>
      {brand.has_psyllium && <Tag>サイリウム配合</Tag>}
      {brand.is_bread_use && <Tag>製パン用</Tag>}
      {brand.is_discontinued && <Tag tone="notice">廃番</Tag>}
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
