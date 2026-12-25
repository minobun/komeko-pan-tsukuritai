// 海外向けの英語ページ（米粉パンを日本の家庭のパンとして紹介する）の定数。
// 本文はページ側に置き、ここには他のページ（サイトマップ・フッター）とも共有する値と出典だけを置く。

export const EN_GUIDE_PATH = "/en/rice-flour-bread";

export type GuideSourceId = "maff" | "naro" | "hiroshima" | "araki" | "jetro";

export type GuideSource = {
  id: GuideSourceId;
  label: string;
  url: string;
};

/** 本文の主張の根拠。本文から [n] で参照する順に並べる */
export const EN_GUIDE_SOURCES: readonly GuideSource[] = [
  {
    id: "maff",
    label:
      "Ministry of Agriculture, Forestry and Fisheries of Japan: usage-based standard for rice flour and non-gluten certification (in Japanese)",
    url: "https://www.maff.go.jp/j/seisan/keikaku/komeko/attach/pdf/index-81.pdf",
  },
  {
    id: "hiroshima",
    label:
      "Hiroshima University (2017): Gluten free rice-flour bread could revolutionize global bread production",
    url: "https://www.hiroshima-u.ac.jp/node/55314",
  },
  {
    id: "naro",
    label:
      "NARO (National Agriculture and Food Research Organization): Production of 100% gluten-free rice flour bread",
    url: "https://www.naro.go.jp/english/about-naro/recent-trends/bread-making/",
  },
  {
    id: "araki",
    label:
      "Araki et al. (2016): Characteristics of Rice Flour Suitable for the Production of Rice Flour Bread, JARQ 50(1), 23–31",
    url: "https://www.jstage.jst.go.jp/article/jarq/50/1/50_23/_article",
  },
  {
    id: "jetro",
    label: "JETRO: Japanese rice flour brands",
    url: "https://japan-food.jetro.go.jp/riceflour/en/brands/",
  },
];

/** 本文中の出典番号（[1] など）。並び順から決まる */
export function getSourceNumber(id: GuideSourceId): number {
  return EN_GUIDE_SOURCES.findIndex((s) => s.id === id) + 1;
}
