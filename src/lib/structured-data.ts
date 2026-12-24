// WBS 6.2: schema.org 構造化データの組み立て（docs/mvp/spec.md §9）
//
// レシピ本文は自前で保有していないため Recipe 型は名乗らない。
// 一覧は ItemList、パンくずは BreadcrumbList のみを出す。
// 銘柄は価格もレビュー評価も持たず、Product として出すと Google に「必須項目が足りない」と
// 判定されるため、Product は名乗らない。

import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./site";
import { formatBrandName, getListedFlours } from "./types";
import type { Recipe } from "./types";

/** トップページに出すサイト全体の定義 */
export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: "ja",
  };
}

/** パンくず。表示中のパンくずナビと同じ階層を渡す */
export function buildBreadcrumbSchema(
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * 一覧ページのItemList。
 * 個々の要素は詳細ページのURLだけを持たせ、内容は詳細ページ側の型に委ねる。
 */
export function buildItemListSchema(
  name: string,
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  };
}

/**
 * レシピ詳細で「そのレシピが使っている銘柄」をItemListとして出す。
 * 独自に紐付けただけの銘柄はレシピが使っているとは限らないため、
 * レシピ記載の銘柄（4.5）だけを載せる（issue #94）。
 */
export function buildRecipeBrandListSchema(recipe: Recipe) {
  const brands = getListedFlours(recipe).flatMap((f) =>
    f.brand ? [f.brand] : [],
  );
  return buildItemListSchema(
    `${recipe.title}で使われている米粉銘柄`,
    brands.map((brand) => ({
      name: formatBrandName(brand),
      path: `/brands/${brand.id}`,
    })),
  );
}
