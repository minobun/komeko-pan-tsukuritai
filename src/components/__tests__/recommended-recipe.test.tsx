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
  memo: null,
  recommend_note: "油を使わず、サイリウムなしで焼ける米粉食パンです。",
  uses_psyllium: false,
  uses_gluten: false,
  uses_oil: false,
  created_at: "2026-01-01T00:00:00Z",
  bread_type: { id: "bt", name: "食パン" },
  flours: [],
  specified_flours: [],
} as RecommendedRecipe;

describe("RecommendedRecipeCard", () => {
  it("見出し・運営者の一言・材料・外部リンクを出す", () => {
    render(<RecommendedRecipeCard recipe={recipe} />);
    const section = screen.getByRole("region", { name: "運営者のおすすめ" });
    expect(within(section).getByText(recipe.recommend_note)).toBeDefined();
    expect(within(section).getByText("サイリウムなし")).toBeDefined();
    expect(within(section).getByText("油なし")).toBeDefined();
    const link = within(section).getByRole("link", { name: /Instagramでレシピを見る/ });
    expect(link.getAttribute("href")).toBe("https://example.com/recipe");
    expect(within(section).getByRole("link", { name: recipe.title }).getAttribute("href")).toBe(
      "/recipes/recipe-1",
    );
  });
});
