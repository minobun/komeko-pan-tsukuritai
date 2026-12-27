// docs/mvp/spec.md §4 のデータモデルに対応する表示用の型定義

import { getGlossaryTerm, type GlossaryTermId } from "./glossary";

export type BreadType = {
  id: string;
  name: string;
  sort_order: number;
};

/** メーカー（製造会社）マスタ。spec §4.8 */
export type Maker = {
  id: string;
  name: string;
  official_url: string | null;
};

export type FlourBrand = {
  id: string;
  /** 製造メーカー（makers への参照）。埋め込み取得に失敗した場合は null */
  maker: Pick<Maker, "id" | "name"> | null;
  product_name: string;
  is_bread_use: boolean;
  has_gluten: boolean;
  has_psyllium: boolean;
  origin: string | null;
  jan_code: string | null;
  official_url: string | null;
  image_url: string | null;
  purchase_url_amazon: string | null;
  purchase_url_rakuten: string | null;
  /** true = 廃番, false = 販売中, null = 販売状況不明 */
  is_discontinued: boolean | null;
  note: string | null;
  created_at: string;
};

/**
 * レシピ本文に記載された米粉の、記載根拠（spec §4.5 recipe_specified_flours）。
 *
 * これはレシピが決まれば変わらない静的な事実だけを表す。「この米粉で作った」という
 * サイト独自の実績は 4.4 recipe_flour_map の紐付けが、「実食したか」は感想の有無が表す
 * （{@link hasBakedReview}）。
 */
export type SpecifiedFlourSource =
  /** レシピ本文中に銘柄の指定が明記されている */
  | "text"
  /** レシピの写真・動画等から銘柄が目視で確認できる */
  | "visual";

export type ResultTag = {
  id: string;
  name: string;
};

export type ReviewAuthorType = "operator" | "user";

/** レシピ×米粉の紐付け（recipe_flour_map）に蓄積される感想 */
export type Review = {
  id: string;
  body: string;
  flour_tips: string | null;
  /** 実際に焼いたときの写真。自前撮影分をpublic配下に置く想定（flour_brands.image_urlと同様） */
  image_url: string | null;
  author_name: string;
  author_type: ReviewAuthorType;
  created_at: string;
};

/** 表示に必要な銘柄フィールドだけに絞った形（インターフェース分離） */
export type RecipeBrand = Pick<
  FlourBrand,
  | "id"
  | "maker"
  | "product_name"
  | "has_gluten"
  | "has_psyllium"
  | "is_discontinued"
>;

/**
 * レシピに紐付けた米粉（recipe_flour_map 経由）。根拠を問わないサイト独自の
 * キュレーションで、感想・仕上がりタグはここにぶら下がる（spec §4.4）。
 */
export type RecipeFlour = {
  result_memo: string | null;
  brand: RecipeBrand | null;
  tags: { tag: ResultTag | null }[];
  reviews: Review[];
};

/** レシピ本文に記載されている米粉（recipe_specified_flours 経由。spec §4.5） */
export type SpecifiedFlour = {
  source: SpecifiedFlourSource;
  brand: RecipeBrand | null;
};

export type Recipe = {
  id: string;
  title: string;
  url: string;
  site_name: string;
  author_name: string;
  memo: string | null;
  /**
   * 運営者のおすすめの一言。値があるレシピをトップの「運営者のおすすめ」に出す。
   * 一覧・詳細の取得では読まないため省略可能にしている
   */
  recommend_note?: string | null;
  /** サイリウム使用有無。null は未確認 */
  uses_psyllium: boolean | null;
  /** グルテン使用有無。null は未確認 */
  uses_gluten: boolean | null;
  /** 油使用有無。null は未確認 */
  uses_oil: boolean | null;
  created_at: string;
  bread_type: Pick<BreadType, "id" | "name"> | null;
  /** サイト独自の紐付け（4.4）。レシピ記載の有無は問わない */
  flours: RecipeFlour[];
  /** レシピ本文に記載されている米粉（4.5） */
  specified_flours: SpecifiedFlour[];
};

/** トップの「運営者のおすすめ」に出すレシピ */
export type RecommendedRecipe = Recipe & { recommend_note: string };

/** 逆引きで返すレシピの最小情報 */
export type BrandRecipeSummary = {
  id: string;
  title: string;
  site_name: string;
  author_name: string;
  status: string;
  created_at: string;
  bread_type: Pick<BreadType, "id" | "name"> | null;
};

/**
 * 銘柄詳細ページの逆引きレシピ。4.4 の紐付けと 4.5 の記載を
 * レシピ単位でまとめた和集合の1行（{@link mergeBrandRecipes}）。
 */
export type BrandRecipe = {
  /** レシピ側の記載根拠。レシピに記載がなく紐付けだけの場合は null */
  specified_source: SpecifiedFlourSource | null;
  result_memo: string | null;
  reviews: Review[];
  recipe: BrandRecipeSummary | null;
};

/** 銘柄が持つメーカー情報の最小単位。表示系の関数はこれだけを受け取る */
type BrandMaker = Pick<FlourBrand, "maker">;
type BrandDisplayName = BrandMaker & Pick<FlourBrand, "product_name">;

/** データ上「メーカーが分からない」ことを表すメーカー名 */
const UNKNOWN_MAKER_NAME = "不明";

/**
 * メーカー名。メーカー未取得や「不明」のときは空文字を返す。
 * 「不明」を名前として出すと、販売状況の「不明」と見分けがつかないため（issue #143）
 */
export function getMakerName(brand: BrandMaker): string {
  const name = brand.maker?.name ?? "";
  return name === UNKNOWN_MAKER_NAME ? "" : name;
}

/** 銘柄名の上に出す小見出し。メーカーが分からないときは「メーカー不明」と書く */
export function getMakerLabel(brand: BrandMaker): string {
  return getMakerName(brand) || "メーカー不明";
}

/** 文の区切り（。！？と、その全角・半角の連続）で分け、空白を除いて比べる */
function splitSentences(text: string): string[] {
  return text.replace(/\s+/g, "").match(/[^。．！？!?]+[。．！？!?]*/g) ?? [];
}

/**
 * 運営者コメントの文がすべて、どれか1件の感想の本文に含まれているか。
 * 含まれていれば同じ文が2回出るので、コメント側を出さない（issue #143）
 */
export function isMemoRepeatedInReviews(
  memo: string,
  reviewBodies: string[],
): boolean {
  const sentences = splitSentences(memo);
  if (sentences.length === 0) return false;
  return reviewBodies.some((body) => {
    const flat = body.replace(/\s+/g, "");
    return sentences.every((sentence) => flat.includes(sentence));
  });
}

/** 一覧・構造化データで使う「メーカー名 商品名」形式の表示名 */
export function formatBrandName(brand: BrandDisplayName): string {
  return [getMakerName(brand), brand.product_name].filter(Boolean).join(" ");
}

/**
 * 銘柄一覧の表示順（メーカー名 → 商品名）。
 * メーカー名は埋め込み取得のためDB側で並べ替えられず、取得後にこれで整列する。
 */
export function compareBrandsByName(
  a: BrandDisplayName,
  b: BrandDisplayName,
): number {
  const byMaker = getMakerName(a).localeCompare(getMakerName(b), "ja");
  return byMaker !== 0
    ? byMaker
    : a.product_name.localeCompare(b.product_name, "ja");
}

/** レシピ側の材料使用有無。DBの null は「未確認」として扱う */
export type IngredientUsage = "used" | "unused" | "unknown";

type RecipeIngredientKey = "uses_psyllium" | "uses_gluten" | "uses_oil";

/**
 * 表示する材料と順序。項目の追加はこの配列への追記だけで済ませる。
 * 材料名は用語集に定義があるものを使い、表記をそちらに一本化する（issue #101）
 */
const RECIPE_INGREDIENTS: {
  key: RecipeIngredientKey;
  glossaryId: GlossaryTermId;
}[] = [
  { key: "uses_psyllium", glossaryId: "psyllium" },
  { key: "uses_gluten", glossaryId: "gluten" },
  { key: "uses_oil", glossaryId: "oil" },
];

export type RecipeIngredientUsage = {
  key: RecipeIngredientKey;
  /** 用語集の見出し語。表示名としてそのまま使える */
  label: string;
  /** 用語の説明を引くためのID */
  glossaryId: GlossaryTermId;
  usage: IngredientUsage;
};

/** レシピの材料使用有無を、表示順に揃えたリストとして返す */
export function getRecipeIngredientUsages(
  recipe: Pick<Recipe, RecipeIngredientKey>,
): RecipeIngredientUsage[] {
  return RECIPE_INGREDIENTS.map(({ key, glossaryId }) => {
    const value = recipe[key];
    return {
      key,
      label: getGlossaryTerm(glossaryId).term,
      glossaryId,
      usage: value === null ? "unknown" : value ? "used" : "unused",
    };
  });
}

export type IngredientLabel = {
  key: RecipeIngredientKey;
  /** 画面に出す文言（例: 「サイリウムなし」「油不明」） */
  text: string;
  /** 未確認（DBの null）なら true。控えめな見た目で出す */
  unknown: boolean;
};

/**
 * 材料のラベル。サイリウム・油は「なし」「不明」（詳細では「使う」も）を出す。
 * グルテンは銘柄側の成分で判定する「グルテンフリー」と紛らわしいので、
 * 詳細で「使う」ときだけ出す（issue #104）
 */
export function getIngredientLabels(
  recipe: Pick<Recipe, RecipeIngredientKey>,
  mode: "card" | "detail",
): IngredientLabel[] {
  return getRecipeIngredientUsages(recipe).flatMap(
    ({ key, label, usage }): IngredientLabel[] => {
    if (key === "uses_gluten") {
      return mode === "detail" && usage === "used"
        ? [{ key, text: `${label}を使う`, unknown: false }]
        : [];
    }
    if (usage === "unknown") return [{ key, text: `${label}不明`, unknown: true }];
    if (usage === "unused") return [{ key, text: `${label}なし`, unknown: false }];
    return mode === "detail" ? [{ key, text: `${label}を使う`, unknown: false }] : [];
    },
  );
}

/**
 * 実食したかどうかは感想（reviews）の有無で表す（spec §4.4/§4.7）。
 * 紐付けや記載根拠は「作れる」ことしか表さないので、実食の判定には使わない。
 */
export function hasBakedReview(recipe: Pick<Recipe, "flours">): boolean {
  return recipe.flours.some((f) => f.reviews.length > 0);
}

/** レシピに紐づく感想（全銘柄分）の合計件数。一覧の「感想 n件」表示に使う */
/**
 * 運営者が焼いたときの写真（運営者の感想に付いた最初の写真）。おすすめ枠で使う。
 * 利用者の投稿写真は使わない。写真がなければ null
 */
export function getOperatorPhotoUrl(
  recipe: Pick<Recipe, "flours">,
): string | null {
  for (const flour of recipe.flours) {
    for (const review of flour.reviews) {
      if (review.author_type === "operator" && review.image_url) {
        return review.image_url;
      }
    }
  }
  return null;
}

/**
 * トップに出すレシピ。運営者が試作した（感想がある）ものを新しい順に優先し、
 * 公式レシピなど未試作の追加分で試作済みのレシピが押し出されないようにする。
 * 試作済みが1件もないときは、新しい順のまま出す
 */
export function pickBakedRecipesFirst<T extends Pick<Recipe, "flours">>(
  recipes: T[],
  limit: number,
): T[] {
  const baked = recipes.filter(hasBakedReview);
  return (baked.length > 0 ? baked : recipes).slice(0, limit);
}

export function countReviews(recipe: Pick<Recipe, "flours">): number {
  return recipe.flours.reduce((sum, f) => sum + f.reviews.length, 0);
}

/** レシピ詳細に並べる「レシピに記載のある米粉」1件。記載の事実に紐付け側の情報を重ねたもの */
export type ListedFlour = SpecifiedFlour & {
  result_memo: string | null;
  tags: { tag: ResultTag | null }[];
  reviews: Review[];
};

/**
 * レシピに記載のある米粉（4.5）を、同じ銘柄の紐付け（4.4）が持つ感想・メモ・タグを
 * 重ねて返す。記載外の銘柄で作った感想はレシピ側の情報ではないので、
 * レシピ詳細では感想セクション（{@link getReviewEntries}）で扱う（issue #66 / #94）。
 */
export function getListedFlours(
  recipe: Pick<Recipe, "flours" | "specified_flours">,
): ListedFlour[] {
  return recipe.specified_flours.map((specified) => {
    // 銘柄が取得できていない記載行は結合先を特定できないため、紐付けを重ねない
    const link = specified.brand
      ? recipe.flours.find((f) => f.brand?.id === specified.brand!.id)
      : undefined;
    return {
      ...specified,
      result_memo: link?.result_memo ?? null,
      tags: link?.tags ?? [],
      reviews: link?.reviews ?? [],
    };
  });
}

/** 重複する銘柄を、最初に現れた順序を保ったまま1件にまとめる */
function uniqueBrands(brands: RecipeBrand[]): RecipeBrand[] {
  return brands.filter(
    (brand, i) => brands.findIndex((b) => b.id === brand.id) === i,
  );
}

/**
 * レシピ本文に記載のある米粉（4.5）だけを重複なく返す。
 *
 * 一覧のカードはこれを使う。4.4 の紐付けは「この米粉でも作れる」という運営者の
 * 判断を含み、レシピが指定した米粉ではないため、一覧に混ぜると誤解を招く（issue #109）。
 */
export function getSpecifiedBrands(
  recipe: Pick<Recipe, "specified_flours">,
): RecipeBrand[] {
  return uniqueBrands(
    recipe.specified_flours.flatMap((f) => (f.brand ? [f.brand] : [])),
  );
}

/** バッジの表示順。根拠の追加はこの配列への追記だけで済ませる */
const SPECIFIED_FLOUR_SOURCES: SpecifiedFlourSource[] = ["text", "visual"];

/**
 * レシピが持つ記載根拠を重複なく返す（issue #104）。
 * 同じ根拠の銘柄が何件あってもバッジは1つでよく、並び順も記載内容で揺れないようにする。
 */
export function getSpecifiedSources(
  recipe: Pick<Recipe, "specified_flours">,
): SpecifiedFlourSource[] {
  return SPECIFIED_FLOUR_SOURCES.filter((source) =>
    recipe.specified_flours.some((f) => f.source === source),
  );
}

/**
 * レシピに関係する銘柄（記載＋紐付け）を重複なく返す。
 * メタデータ・構造化データ・絞り込みなど「このレシピの銘柄」を扱う箇所で使う。
 */
export function getRecipeBrands(
  recipe: Pick<Recipe, "flours" | "specified_flours">,
): RecipeBrand[] {
  return uniqueBrands(
    [...recipe.specified_flours, ...recipe.flours].flatMap((f) =>
      f.brand ? [f.brand] : [],
    ),
  );
}

/** 感想1件と、その感想で使った銘柄の組（レシピ詳細の感想セクション用） */
export type ReviewEntry = {
  review: Review;
  brand: RecipeFlour["brand"];
};

/**
 * レシピに紐づく全感想を、使った銘柄の情報つきで新しい順に返す。
 * レシピ記載外の米粉で作った感想も含む（issue #66）。
 */
export function getReviewEntries(recipe: Pick<Recipe, "flours">): ReviewEntry[] {
  return recipe.flours
    .flatMap((f) => f.reviews.map((review) => ({ review, brand: f.brand })))
    .sort((a, b) => (a.review.created_at < b.review.created_at ? 1 : -1));
}

/**
 * 銘柄詳細の「この銘柄で作れるレシピ」。レシピ側に記載の根拠があるものを返す（issue #67）。
 */
export function getConfirmedBrandRecipes(rows: BrandRecipe[]): BrandRecipe[] {
  return rows.filter((row) => row.specified_source !== null);
}

/**
 * 銘柄詳細の「作れるかも？」レシピ。レシピ本文に記載はないが、
 * この米粉で紐付けているもの（＝ 4.5 に対応行がない紐付け）を返す（issue #67 / #94）。
 */
export function getPossibleBrandRecipes(rows: BrandRecipe[]): BrandRecipe[] {
  return rows.filter((row) => row.specified_source === null);
}

/** 逆引きの元になる recipe_flour_map の行（紐付け側） */
export type BrandRecipeLinkRow = {
  result_memo: string | null;
  reviews: Review[];
  recipe: BrandRecipeSummary | null;
};

/** 逆引きの元になる recipe_specified_flours の行（レシピ記載側） */
export type BrandRecipeSpecifiedRow = {
  source: SpecifiedFlourSource;
  recipe: BrandRecipeSummary | null;
};

/**
 * 逆引き用に 4.4 の紐付けと 4.5 の記載をレシピ単位でまとめ、公開中のものだけを
 * 新しい順に返す（spec §4.5「表示・逆引きは 4.4 と 4.5 の和集合を使う」）。
 *
 * 同じ (レシピ, 銘柄) が両方に存在しうるため、レシピIDで突き合わせて1行にする。
 */
export function mergeBrandRecipes(
  links: BrandRecipeLinkRow[],
  specified: BrandRecipeSpecifiedRow[],
): BrandRecipe[] {
  const sourceByRecipeId = new Map(
    specified.flatMap((row) => (row.recipe ? [[row.recipe.id, row]] : [])),
  );
  const merged = new Map<string, BrandRecipe>();

  for (const link of links) {
    if (!link.recipe) continue;
    merged.set(link.recipe.id, {
      specified_source: sourceByRecipeId.get(link.recipe.id)?.source ?? null,
      result_memo: link.result_memo,
      reviews: link.reviews,
      recipe: link.recipe,
    });
  }
  // 紐付けがなく記載だけのレシピも「作れるレシピ」として逆引きに出す
  for (const row of specified) {
    if (!row.recipe || merged.has(row.recipe.id)) continue;
    merged.set(row.recipe.id, {
      specified_source: row.source,
      result_memo: null,
      reviews: [],
      recipe: row.recipe,
    });
  }

  return [...merged.values()]
    .filter((row) => row.recipe!.status === "published")
    .sort((a, b) => (a.recipe!.created_at < b.recipe!.created_at ? 1 : -1));
}

/**
 * 関係する銘柄（記載＋紐付け）がすべてグルテンなしのレシピを「グルテンフリー」と扱う。
 * 銘柄が1つもない、または銘柄未取得の行があるレシピは判定不能なので false。
 */
export function isGlutenFree(
  recipe: Pick<Recipe, "flours" | "specified_flours">,
): boolean {
  const rows = [...recipe.specified_flours, ...recipe.flours];
  return (
    rows.length > 0 && rows.every((f) => f.brand !== null && !f.brand.has_gluten)
  );
}
