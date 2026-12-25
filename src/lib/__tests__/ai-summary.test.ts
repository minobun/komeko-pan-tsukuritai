import { describe, expect, it } from "vitest";
import { buildLlmsTxt, describeBrand } from "@/lib/ai-summary";
import type { FlourBrand, Recipe, RecipeBrand, Review } from "@/lib/types";

function makeBrand(overrides: Partial<FlourBrand> = {}): FlourBrand {
  return {
    id: "brand-1",
    maker: { id: "maker-1", name: "テスト製粉" },
    product_name: "テスト米粉",
    is_bread_use: true,
    has_gluten: false,
    has_psyllium: false,
    origin: null,
    jan_code: null,
    official_url: null,
    image_url: null,
    purchase_url_amazon: null,
    purchase_url_rakuten: null,
    is_discontinued: false,
    note: null,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  } as FlourBrand;
}

function toRecipeBrand(brand: FlourBrand): RecipeBrand {
  return {
    id: brand.id,
    maker: brand.maker,
    product_name: brand.product_name,
    has_gluten: brand.has_gluten,
    has_psyllium: brand.has_psyllium,
    is_discontinued: brand.is_discontinued,
  };
}

const review: Review = {
  id: "review-1",
  body: "ふんわり焼けた",
  flour_tips: null,
  image_url: null,
  author_name: "運営者",
  author_type: "operator",
  created_at: "2026-01-01T00:00:00Z",
};

function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: "recipe-1",
    title: "米粉の食パン",
    url: "https://example.com/recipe",
    site_name: "テストブログ",
    author_name: "山田",
    memo: null,
    uses_psyllium: false,
    uses_gluten: false,
    uses_oil: null,
    created_at: "2026-01-01T00:00:00Z",
    bread_type: { id: "bt-1", name: "食パン" },
    flours: [],
    specified_flours: [],
    ...overrides,
  } as Recipe;
}

describe("describeBrand（銘柄ページの要約文）", () => {
  it("メーカー名・成分・用途・記載レシピ数を1文にまとめる", () => {
    expect(describeBrand(makeBrand(), 2)).toBe(
      "テスト製粉の「テスト米粉」は、グルテンフリーの製パン用米粉です。このサイトでは、この米粉の記載があるレシピを2件紹介しています。",
    );
  });

  it("グルテン入り・サイリウム配合はそのまま書き、製パン用でなければ用途を書かない", () => {
    const text = describeBrand(
      makeBrand({ has_gluten: true, has_psyllium: true, is_bread_use: false }),
      1,
    );
    expect(text).toContain("グルテン入り・サイリウム配合の米粉です。");
    expect(text).not.toContain("製パン用");
  });

  it("メーカーが分からないときはメーカー名を書かない", () => {
    const text = describeBrand(
      makeBrand({ maker: { id: "m", name: "不明" } }),
      0,
    );
    expect(text.startsWith("「テスト米粉」は")).toBe(true);
  });

  it("記載のあるレシピがまだないときは、まだないと書く", () => {
    expect(describeBrand(makeBrand(), 0)).toContain(
      "この米粉の記載があるレシピは、まだ登録されていません。",
    );
  });
});

describe("buildLlmsTxt", () => {
  const brand = makeBrand();
  const baked = makeRecipe({
    id: "recipe-baked",
    title: "試作した丸パン",
    bread_type: { id: "bt-2", name: "丸パン" },
    specified_flours: [{ source: "text", brand: toRecipeBrand(brand) }],
    flours: [
      { result_memo: null, brand: toRecipeBrand(brand), tags: [], reviews: [review] },
    ],
  });
  const untested = makeRecipe({ id: "recipe-untested", title: "未試作の食パン" });
  const text = buildLlmsTxt({
    siteUrl: "https://komeko.example",
    recipes: [untested, baked],
    brands: [brand],
  });

  it("llms.txtの形式（H1のサイト名と引用のサイト説明）で始まる", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe("# 米粉パンつくりたい");
    expect(lines[2].startsWith("> ")).toBe(true);
  });

  it("銘柄は自サイトの詳細ページへのリンクと、成分・記載レシピ数を出す", () => {
    expect(text).toContain(
      "- [テスト製粉 テスト米粉](https://komeko.example/brands/brand-1): グルテンフリー・製パン用・記載のあるレシピ1件",
    );
  });

  it("運営者が試作したレシピを先に、そのほかのレシピを後に分けて出す", () => {
    const bakedAt = text.indexOf("試作した丸パン");
    const untestedAt = text.indexOf("未試作の食パン");
    expect(text.indexOf("## 運営者が試作したレシピ")).toBeLessThan(bakedAt);
    expect(text.indexOf("## そのほかのレシピ")).toBeLessThan(untestedAt);
    expect(bakedAt).toBeLessThan(untestedAt);
  });

  it("レシピは自サイトのページにリンクし、掲載元・作者・使用米粉・材料を添える", () => {
    expect(text).toContain(
      "- [試作した丸パン](https://komeko.example/recipes/recipe-baked): 丸パン。テストブログ（山田さん）掲載。レシピに記載の米粉: テスト製粉 テスト米粉。サイリウムなし・油不明",
    );
  });

  it("英語の質問でも拾われるよう、ページ一覧の前に英語の説明を置く", () => {
    const at = text.indexOf("## About this site (English)");
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(text.indexOf("## ページ"));
    expect(text).toContain("Japanese rice flour");
  });

  it("外部レシピのURLやレシピ本文は載せない", () => {
    expect(text).not.toContain("https://example.com/recipe");
    expect(text).not.toContain("ふんわり焼けた");
  });

  it("廃番・販売状況不明の銘柄はそれと分かるように書く", () => {
    const t = buildLlmsTxt({
      siteUrl: "https://komeko.example",
      recipes: [],
      brands: [
        makeBrand({ id: "b-old", is_discontinued: true }),
        makeBrand({ id: "b-unknown", is_discontinued: null }),
      ],
    });
    expect(t).toMatch(/b-old\): [^\n]*廃番と思われる/);
    expect(t).toMatch(/b-unknown\): [^\n]*販売状況不明/);
  });
});
