// AI検索・AIアシスタントに読まれやすくするための要約（llms.txt と銘柄ページの要約文）
//
// どちらもDBの事実だけから組み立て、運営者が書いていない感想や推測は足さない。
// レシピ本文・外部レシピのURLは載せず、リンク先は自サイトのページにする
// （引用されたときに、このサイトへ来てもらうため）。

import { SITE_DESCRIPTION, SITE_NAME } from "./site";
import {
  formatBrandName,
  getIngredientLabels,
  getListedFlours,
  getMakerName,
  hasBakedReview,
} from "./types";
import type { FlourBrand, Recipe } from "./types";

type BrandFacts = Pick<
  FlourBrand,
  "maker" | "product_name" | "has_gluten" | "has_psyllium" | "is_bread_use"
>;

/** 成分の言い方。画面のラベル（BrandChips）と同じ語を使う */
function brandComposition(brand: BrandFacts): string[] {
  return [
    brand.has_gluten ? "グルテン入り" : "グルテンフリー",
    ...(brand.has_psyllium ? ["サイリウム配合"] : []),
  ];
}

/**
 * 銘柄ページの冒頭に置く要約文。
 * AIの回答や検索結果でそのまま引用されやすいよう、主語のある完結した文にする。
 */
export function describeBrand(
  brand: BrandFacts,
  listedRecipeCount: number,
): string {
  const maker = getMakerName(brand);
  const subject = `${maker ? `${maker}の` : ""}「${brand.product_name}」`;
  const kind = `${brandComposition(brand).join("・")}の${brand.is_bread_use ? "製パン用" : ""}米粉です。`;
  const recipes =
    listedRecipeCount > 0
      ? `このサイトでは、この米粉の記載があるレシピを${listedRecipeCount}件紹介しています。`
      : "この米粉の記載があるレシピは、まだ登録されていません。";
  return `${subject}は、${kind}${recipes}`;
}

/**
 * 英語の質問でもサイトを見つけてもらうための説明。サイト本体は日本語のまま。
 * 書くのはこのサイトの仕組みという事実だけにする。
 */
export const ENGLISH_SUMMARY = [
  `${SITE_NAME} ("I want to make rice flour bread") is a Japanese-language site about komeko-pan: bread made with komeko (米粉), Japanese rice flour.`,
  "Rice flour brands differ in properties such as water absorption, so the same recipe can turn out differently depending on the flour. The site links each recipe to the rice flour brand named in it, checked by eye by the operator, so readers can find recipes by the flour they already have.",
  "Recipes themselves are on external Japanese sites; this site only links to them. Recipes marked as tested by the operator have been baked and reviewed by the operator.",
].join(" ");

/** 銘柄ごとに「レシピに記載がある」レシピ数を数える */
function countListedRecipes(recipes: Recipe[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const recipe of recipes) {
    const ids = new Set(
      getListedFlours(recipe).flatMap((f) => (f.brand ? [f.brand.id] : [])),
    );
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

function brandLine(siteUrl: string, brand: FlourBrand, count: number): string {
  const facts = [
    ...brandComposition(brand),
    ...(brand.is_bread_use ? ["製パン用"] : []),
    `記載のあるレシピ${count}件`,
    ...(brand.is_discontinued === true ? ["廃番と思われる"] : []),
    ...(brand.is_discontinued === null ? ["販売状況不明"] : []),
  ];
  return `- [${formatBrandName(brand)}](${siteUrl}/brands/${brand.id}): ${facts.join("・")}`;
}

function recipeLine(siteUrl: string, recipe: Recipe): string {
  const brands = getListedFlours(recipe).flatMap((f) =>
    f.brand ? [formatBrandName(f.brand)] : [],
  );
  const ingredients = getIngredientLabels(recipe, "detail").map((l) => l.text);
  const parts = [
    `${recipe.bread_type?.name ?? "米粉パン"}。${recipe.site_name}（${recipe.author_name}さん）掲載。`,
    brands.length > 0 ? `レシピに記載の米粉: ${brands.join("、")}。` : "",
    ingredients.join("・"),
  ];
  return `- [${recipe.title}](${siteUrl}/recipes/${recipe.id}): ${parts.join("")}`;
}

/**
 * /llms.txt の本文（https://llmstxt.org の形式）。
 * AIがサイトの中身と各ページの場所を1回で把握できるよう、銘柄とレシピの索引を出す。
 */
export function buildLlmsTxt({
  siteUrl,
  recipes,
  brands,
}: {
  siteUrl: string;
  recipes: Recipe[];
  brands: FlourBrand[];
}): string {
  const counts = countListedRecipes(recipes);
  const baked = recipes.filter(hasBakedReview);
  const others = recipes.filter((r) => !hasBakedReview(r));

  const section = (title: string, lines: string[]) =>
    lines.length > 0 ? ["", `## ${title}`, "", ...lines] : [];

  return [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "米粉は銘柄によって吸水率などの性質が違うため、同じレシピでも仕上がりが変わります。このサイトは、米粉パンのレシピと「そのレシピに記載のある米粉銘柄」を運営者が目視で確かめて紐付け、銘柄からレシピを逆引きできるようにした個人運営のサイトです。",
    "レシピ本文・写真は転載していません。各レシピのページから掲載元のレシピへリンクしています。「運営者が試作したレシピ」は、運営者が実際に焼いて感想を載せているものです。",
    "",
    "## About this site (English)",
    "",
    ENGLISH_SUMMARY,
    ...section("ページ", [
      `- [レシピから探す](${siteUrl}/recipes): 米粉パンのレシピ一覧。グルテン・サイリウム・油の有無で絞り込めます`,
      `- [米粉の銘柄から探す](${siteUrl}/brands): 米粉銘柄の一覧と、銘柄ごとの成分・作れるレシピ`,
      `- [このサイトについて](${siteUrl}/about): 調査方法、ラベルの意味、米粉パンの用語集`,
    ]),
    ...section(
      "米粉の銘柄",
      brands.map((b) => brandLine(siteUrl, b, counts.get(b.id) ?? 0)),
    ),
    ...section(
      "運営者が試作したレシピ",
      baked.map((r) => recipeLine(siteUrl, r)),
    ),
    ...section(
      "そのほかのレシピ",
      others.map((r) => recipeLine(siteUrl, r)),
    ),
    "",
  ].join("\n");
}
