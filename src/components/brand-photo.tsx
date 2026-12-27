import { getBrandPhotoCredit } from "@/lib/brand-photo";
import type { FlourBrand } from "@/lib/types";
import { BrandImage } from "./brand-image";

type Props = {
  brand: Pick<FlourBrand, "image_url" | "maker" | "product_name">;
  className?: string;
};

/** 銘柄ページの写真。運営者が撮った写真には、その旨を下に小さく添える */
export function BrandPhoto({ brand, className }: Props) {
  if (!brand.image_url) return null;
  const credit = getBrandPhotoCredit(brand.image_url);
  return (
    <figure>
      <BrandImage brand={brand} className={className} />
      {credit && (
        <figcaption className="mt-1 text-xs text-stone-500">{credit}</figcaption>
      )}
    </figure>
  );
}
