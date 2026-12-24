// issue #143: デザイン精査で見つかった表示の崩れ・取り違えの回帰テスト
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { BrandRecipe, FlourBrand } from "@/lib/types";
import { BrandImage } from "../brand-image";
import { BrandListItem } from "../brand-list-item";
import { BrandRecipeCard } from "../brand-recipe-card";

afterEach(cleanup);

function makeBrand(overrides: Partial<FlourBrand> = {}): FlourBrand {
  return {
    id: "brand-1",
    maker: { id: "maker-1", name: "不明" },
    product_name: "My粉",
    has_gluten: false,
    has_psyllium: false,
    is_bread_use: false,
    is_discontinued: null,
    image_url: null,
    ...overrides,
  } as unknown as FlourBrand;
}

function makeRow(overrides: Partial<BrandRecipe> = {}): BrandRecipe {
  return {
    specified_source: null,
    result_memo: null,
    reviews: [],
    recipe: {
      id: "recipe-1",
      title: "米粉のスコーン",
      site_name: "Cookpad",
      author_name: "テスト",
      status: "published",
      created_at: "2026-01-01T00:00:00Z",
      bread_type: { id: "bt-1", name: "その他" },
    },
    ...overrides,
  } as BrandRecipe;
}

describe("BrandListItem", () => {
  it("メーカー不明は「メーカー不明」と書き、販売状況の不明と区別する", () => {
    render(<BrandListItem brand={makeBrand()} reviewCount={0} />);
    expect(screen.getByText("メーカー不明")).toBeDefined();
    expect(screen.queryByText("不明")).toBeNull();
    expect(screen.getByText("販売状況不明")).toBeDefined();
  });

  it("感想の件数はラベルの行に混ぜない", () => {
    render(<BrandListItem brand={makeBrand()} reviewCount={2} />);
    const groups = screen.getAllByRole("group");
    for (const group of groups) {
      expect(within(group).queryByText(/感想/)).toBeNull();
    }
    expect(screen.getByText("感想 2件")).toBeDefined();
  });
});

describe("BrandRecipeCard", () => {
  it("レシピ一覧のカードと同じく、タイトルを先に出し、根拠は「確認」の行にまとめる", () => {
    const { container } = render(<BrandRecipeCard row={makeRow()} />);
    const heading = screen.getByRole("heading", { name: "米粉のスコーン" });
    const group = screen.getByRole("group", { name: "確認" });
    expect(within(group).getByText("作れるかも？")).toBeDefined();
    // タイトルがラベルより前にある
    expect(
      heading.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // パン種別はラベルではなくメタ情報の行に出す
    expect(container.textContent).toContain("その他 ・ Cookpad");
  });
});

describe("BrandImage", () => {
  it("画像がない銘柄では空き枠を出さない", () => {
    const { container } = render(<BrandImage brand={makeBrand()} />);
    expect(container.innerHTML).toBe("");
  });
});
