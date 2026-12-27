// 銘柄の写真が運営者の撮影かどうか（運営者の写真には撮影者を添える）
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getBrandPhotoCredit } from "../brand-photo";

describe("getBrandPhotoCredit", () => {
  it("サイト内（public配下）の写真は運営者の撮影として扱う", () => {
    expect(getBrandPhotoCredit("/brands/tomiz.webp")).toBe("運営者が撮影");
  });

  it("外部URLの写真には撮影者を出さない", () => {
    expect(getBrandPhotoCredit("https://example.com/a.jpg")).toBeNull();
    expect(getBrandPhotoCredit("//example.com/a.jpg")).toBeNull();
  });

  it("写真がなければ何も出さない", () => {
    expect(getBrandPhotoCredit(null)).toBeNull();
  });
});

describe("data/flour_brands.json の写真", () => {
  const brands: { product_name: string; image_url: string | null }[] =
    JSON.parse(
      readFileSync(join(process.cwd(), "data/flour_brands.json"), "utf8"),
    );

  it("サイト内の写真はpublic配下に実在する", () => {
    const local = brands.filter((b) => b.image_url?.startsWith("/"));
    for (const brand of local) {
      expect(
        existsSync(join(process.cwd(), "public", brand.image_url!)),
        `${brand.product_name}: ${brand.image_url}`,
      ).toBe(true);
    }
  });
});
