import { formatBrandName, type FlourBrand } from "@/lib/types";

type Props = {
  brand: Pick<FlourBrand, "image_url" | "maker" | "product_name">;
  className?: string;
};

/**
 * 銘柄の商品画像。画像はpublic配下の自前撮影分（spec §6）を想定するが、
 * 任意URLも許容するためnext/imageではなくimgを使う。
 * 画像がない銘柄では何も出さない。空き枠は画面でいちばん目立ってしまうため（issue #143）
 */
export function BrandImage({ brand, className }: Props) {
  if (!brand.image_url) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={brand.image_url}
      alt={formatBrandName(brand)}
      loading="lazy"
      className={`bg-white object-contain ${className ?? ""}`}
    />
  );
}
