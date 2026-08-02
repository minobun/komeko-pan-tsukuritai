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
      />,
    );
    const image = screen.getByRole("img", { name: "焼いたときの写真" });
    expect(image.getAttribute("src")).toBe("/reviews/baked-1.jpg");
  });

  it("image_urlがなければ写真を表示しない", () => {
    render(<RecipeReviewList entries={[makeEntry()]} />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});
