import Link from "next/link";
import { getMakerLabel, type FlourBrand } from "@/lib/types";
import { BrandChips } from "./brand-card";
import { BrandImage } from "./brand-image";

type Props = {
  brand: FlourBrand;
  /** この銘柄を使って作った感想の件数。渡さないときは件数の行を出さない */
  reviewCount?: number;
};

/** 銘柄一覧・トップの1行。上下で見比べられるよう、画像がある銘柄は画像を左に置く */
export function BrandListItem({ brand, reviewCount }: Props) {
  return (
    <Link
      href={`/brands/${brand.id}`}
      className="flex items-start gap-4 rounded-lg border border-stone-200 bg-white p-4 transition-colors hover:border-stone-300"
    >
      <BrandImage
        brand={brand}
        className="h-20 w-20 shrink-0 rounded-md border border-stone-100"
      />
      <div className="min-w-0">
        <p className="text-xs text-stone-500">{getMakerLabel(brand)}</p>
        <h3 className="mt-0.5 font-semibold leading-snug text-stone-900">
          {brand.product_name}
        </h3>
        <div className="mt-2">
          <BrandChips brand={brand} />
        </div>
        {/* 件数はラベルと混ざると成分の一つに見えるため、文字だけで別の行に出す */}
        {reviewCount !== undefined && (
          <p className="mt-2 text-xs text-stone-500">感想 {reviewCount}件</p>
        )}
      </div>
    </Link>
  );
}
