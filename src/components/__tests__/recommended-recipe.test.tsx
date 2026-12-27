import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { RecommendedRecipe } from "@/lib/types";
import { RecommendedRecipeCard } from "../recommended-recipe";

afterEach(cleanup);

const recipe = {
  id: "recipe-1",
  title: "油なしサイリウムなしで美味しい米粉食パン",
  url: "https://example.com/recipe",
  site_name: "Instagram",
  author_name: "ハセ",
  memo: "砂糖を減らし、発酵を長めにとった。",
  recommend_note: "油を使わず、サイリウムなしで焼ける米粉食パンです。",
  uses_psyllium: false,
  uses_gluten: false,
  uses_oil: false,
  created_at: "2026-01-01T00:00:00Z",
  bread_type: { id: "bt", name: "食パン" },
  flours: [],
  specified_flours: [
    {
      source: "text",
      brand: {
        id: "brand-1",
        maker: { id: "m", name: "富澤商店" },
        product_name: "パン用米粉",
        has_gluten: false,
        has_psyllium: false,
        is_discontinued: false,
      },
    },
  ],
} as RecommendedRecipe;

describe("RecommendedRecipeCard", () => {
  it("見出し・運営者の一言・材料・外部リンクを出す", () => {
    render(<RecommendedRecipeCard recipe={recipe} />);
    const section = screen.getByRole("region", { name: "運営者のおすすめ" });
    expect(within(section).getByText(recipe.recommend_note)).toBeDefined();
    expect(within(section).getByText("砂糖を減らし、発酵を長めにとった。")).toBeDefined();
    expect(
      within(section).getByRole("link", { name: "富澤商店 パン用米粉" }).getAttribute("href"),
    ).toBe("/brands/brand-1");
    expect(within(section).getByText("サイリウムなし")).toBeDefined();
    expect(within(section).getByText("油なし")).toBeDefined();
    const link = within(section).getByRole("link", { name: /Instagramでレシピを見る/ });
    expect(link.getAttribute("href")).toBe("https://example.com/recipe");
    expect(within(section).getByRole("link", { name: recipe.title }).getAttribute("href")).toBe(
      "/recipes/recipe-1",
    );
  });

  it("運営者が焼いた写真があれば出す", () => {
    const withPhoto = {
      ...recipe,
      flours: [
        {
          result_memo: null,
          brand: recipe.specified_flours[0].brand,
          tags: [],
          reviews: [
            {
              id: "rv",
              body: "美味しかった",
              flour_tips: null,
              image_url: "/reviews/bread.webp",
              author_name: "運営者",
              author_type: "operator",
              created_at: "2026-01-01T00:00:00Z",
            },
          ],
        },
      ],
    } as unknown as RecommendedRecipe;
    render(<RecommendedRecipeCard recipe={withPhoto} />);
    const img = screen.getByRole("img", { name: `運営者が焼いた${recipe.title}` });
    expect(img.getAttribute("src")).toBe("/reviews/bread.webp");
  });

  it("写真がなければ画像は出さない", () => {
    render(<RecommendedRecipeCard recipe={recipe} />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});
