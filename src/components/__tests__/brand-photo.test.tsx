// 銘柄ページの写真と、運営者の撮影であることの表示
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { FlourBrand } from "@/lib/types";
import { BrandPhoto } from "../brand-photo";

afterEach(cleanup);

function makeBrand(image_url: string | null) {
  return {
    image_url,
    maker: { id: "m1", name: "富澤商店" },
    product_name: "九州産米(ミズホチカラ)パン用米粉",
  } as Pick<FlourBrand, "image_url" | "maker" | "product_name">;
}

describe("BrandPhoto", () => {
  it("運営者の写真なら、画像と「運営者が撮影」を出す", () => {
    render(<BrandPhoto brand={makeBrand("/brands/tomiz.webp")} />);
    expect(screen.getByRole("img")).toBeDefined();
    expect(screen.getByText("運営者が撮影")).toBeDefined();
  });

  it("外部の画像なら、撮影者は出さない", () => {
    render(<BrandPhoto brand={makeBrand("https://example.com/a.jpg")} />);
    expect(screen.getByRole("img")).toBeDefined();
    expect(screen.queryByText("運営者が撮影")).toBeNull();
  });

  it("写真がなければ何も出さない", () => {
    const { container } = render(<BrandPhoto brand={makeBrand(null)} />);
    expect(container.innerHTML).toBe("");
  });
});
