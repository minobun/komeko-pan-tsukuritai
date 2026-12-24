import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Review, ReviewEntry } from "@/lib/types";
import { RecipeReviewList } from "../recipe-review-list";

afterEach(cleanup);

function makeReview(overrides: Partial<Review> = {}): Review {
  return {
    id: "review-1",
    body: "おいしい",
    flour_tips: null,
    image_url: null,
    author_name: "運営者",
    author_type: "operator",
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeEntry(overrides: Partial<ReviewEntry> = {}): ReviewEntry {
  return {
    review: makeReview(),
    brand: null,
    ...overrides,
  };
}

describe("RecipeReviewList", () => {
  it("感想にimage_urlがあれば焼いた写真を表示する", () => {
    render(
      <RecipeReviewList
        entries={[
          makeEntry({
            review: makeReview({ image_url: "/reviews/baked-1.jpg" }),
          }),
        ]}
        listedBrandIds={[]}
      />,
    );
    const image = screen.getByRole("img", { name: "焼いたときの写真" });
    expect(image.getAttribute("src")).toBe("/reviews/baked-1.jpg");
  });

  it("image_urlがなければ写真を表示しない", () => {
    render(<RecipeReviewList entries={[makeEntry()]} listedBrandIds={[]} />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  describe("誰が・どの米粉で作ったか（issue #148）", () => {
    const brand = {
      id: "brand-1",
      maker: { id: "m", name: "富澤商店" },
      product_name: "パン用米粉",
      has_gluten: false,
      has_psyllium: false,
      is_discontinued: false,
    } as ReviewEntry["brand"];

    it("先頭に誰の感想かを出し、使った米粉を銘柄ページへのリンクで出す", () => {
      render(<RecipeReviewList entries={[makeEntry({ brand })]} listedBrandIds={[]} />);
      expect(screen.getByText("運営者の感想")).toBeDefined();
      expect(screen.getByText("使った米粉：")).toBeDefined();
      expect(
        screen.getByRole("link", { name: "富澤商店 パン用米粉" }).getAttribute("href"),
      ).toBe("/brands/brand-1");
    });

    it("一般の人の感想は名前で出す", () => {
      render(
        <RecipeReviewList
          entries={[
            makeEntry({
              brand,
              review: makeReview({ author_type: "user", author_name: "はな" }),
            }),
          ]}
          listedBrandIds={[]}
        />,
      );
      expect(screen.getByText("はなさんの感想")).toBeDefined();
    });

    it("使った米粉がレシピ記載の米粉なら「レシピと同じ米粉」と出す", () => {
      render(
        <RecipeReviewList entries={[makeEntry({ brand })]} listedBrandIds={["brand-1"]} />,
      );
      expect(screen.getByText("レシピと同じ米粉")).toBeDefined();
    });

    it("レシピに別の米粉の記載があれば「レシピとは別の米粉」と出す", () => {
      render(
        <RecipeReviewList entries={[makeEntry({ brand })]} listedBrandIds={["brand-2"]} />,
      );
      expect(screen.getByText("レシピとは別の米粉")).toBeDefined();
    });

    it("レシピに米粉の記載がなければ「レシピに米粉の記載なし」と出す", () => {
      render(<RecipeReviewList entries={[makeEntry({ brand })]} listedBrandIds={[]} />);
      expect(screen.getByText("レシピに米粉の記載なし")).toBeDefined();
    });

    it("銘柄が分からない感想には米粉の行を出さない", () => {
      render(<RecipeReviewList entries={[makeEntry()]} listedBrandIds={[]} />);
      expect(screen.queryByText("使った米粉：")).toBeNull();
    });
  });
});

