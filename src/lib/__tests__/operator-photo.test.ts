// おすすめ枠に出す、運営者が焼いたときの写真
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getOperatorPhotoUrl, type Recipe, type Review } from "../types";

function review(partial: Partial<Review>): Review {
  return {
    id: "r",
    body: "美味しかった",
    flour_tips: null,
    image_url: null,
    author_name: "運営者",
    author_type: "operator",
    created_at: "2026-01-01T00:00:00Z",
    ...partial,
  };
}

function recipeWith(reviews: Review[][]): Pick<Recipe, "flours"> {
  return {
    flours: reviews.map((rs) => ({ reviews: rs })),
  } as unknown as Pick<Recipe, "flours">;
}

describe("getOperatorPhotoUrl", () => {
  it("運営者の感想に写真があれば、その写真を返す", () => {
    const recipe = recipeWith([[review({ image_url: "/reviews/a.webp" })]]);
    expect(getOperatorPhotoUrl(recipe)).toBe("/reviews/a.webp");
  });

  it("写真のない感想は飛ばして、写真のある運営者の感想を探す", () => {
    const recipe = recipeWith([
      [review({})],
      [review({ image_url: "/reviews/b.webp" })],
    ]);
    expect(getOperatorPhotoUrl(recipe)).toBe("/reviews/b.webp");
  });

  it("運営者以外の写真は使わない", () => {
    const recipe = recipeWith([
      [review({ author_type: "user", image_url: "/reviews/c.webp" })],
    ]);
    expect(getOperatorPhotoUrl(recipe)).toBeNull();
  });

  it("写真がなければnull", () => {
    expect(getOperatorPhotoUrl(recipeWith([]))).toBeNull();
  });
});

describe("data/reviews.json の写真", () => {
  it("サイト内の写真はpublic配下に実在する", () => {
    const reviews: { id: string; image_url: string | null }[] = JSON.parse(
      readFileSync(join(process.cwd(), "data/reviews.json"), "utf8"),
    );
    for (const r of reviews.filter((x) => x.image_url?.startsWith("/"))) {
      expect(
        existsSync(join(process.cwd(), "public", r.image_url!)),
        `${r.id}: ${r.image_url}`,
      ).toBe(true);
    }
  });
});
