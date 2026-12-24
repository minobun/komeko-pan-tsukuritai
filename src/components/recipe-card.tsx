import Link from "next/link";
import {
  countReviews,
  getRecipeIngredientUsages,
  getSpecifiedBrands,
  getSpecifiedSources,
  hasBakedReview,
  isGlutenFree,
  type Recipe,
} from "@/lib/types";
import { BakedBadge } from "./baked-badge";
import { SpecifiedFlourBadge } from "./specified-flour-badge";
import { Tag, TagGroup } from "./tag";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  // レシピ本文に記載のある米粉だけを出す。運営者が独自に紐付けた「作れるかも」の
  // 米粉はレシピが指定したものではないため、一覧には混ぜない（issue #109）
  const brands = getSpecifiedBrands(recipe);
  const reviewCount = countReviews(recipe);
  // グルテンは銘柄側の成分で判定する「グルテンフリー」バッジと紛らわしいので、
  // 材料タグとしてはサイリウム・油だけを出す（issue #104）
  const freeIngredients = getRecipeIngredientUsages(recipe).filter(
    (ingredient) =>
      ingredient.usage === "unused" && ingredient.key !== "uses_gluten",
  );

  return (
    // カード全体をクリック可能にしつつ銘柄リンクも置けるよう、タイトルのリンクを
    // 疑似要素でカードいっぱいに広げる。リンクの入れ子は作らない（issue #105）
    <div className="relative flex h-full flex-col rounded-lg border border-stone-200 bg-white p-4 transition-colors hover:border-stone-300">
      {/* 画面を静かに保つため、タイトルを先頭にし、ラベルは色数を絞った Tag にまとめる */}
      {/* 件数はタイトルの最後の行に続けて出す。flexで並べると件数だけが次の行に落ちる（issue #143） */}
      <h3 className="font-semibold leading-snug text-stone-900">
        <Link
          href={`/recipes/${recipe.id}`}
          className="after:absolute after:inset-0 after:content-['']"
        >
          {recipe.title}
        </Link>
        <span className="ml-2 whitespace-nowrap text-xs font-medium text-stone-500">
          💬 {reviewCount}
        </span>
      </h3>
      <p className="mt-1 text-xs text-stone-500">
        {recipe.bread_type && <>{recipe.bread_type.name} ・ </>}
        {recipe.site_name} ／ {recipe.author_name}さん
      </p>
      {/* ラベルは種類ごとに行を分ける：材料の特徴と、銘柄・試作の確認状況 */}
      <div className="mt-3 space-y-1.5">
        <TagGroup label="材料">
          {isGlutenFree(recipe) && <Tag>グルテンフリー</Tag>}
          {freeIngredients.map((ingredient) => (
            <Tag key={ingredient.key}>{ingredient.label}なし</Tag>
          ))}
        </TagGroup>
        {/* レシピ本文に銘柄の記載があるかは検証レベルの明示なので一覧にも出す（spec §2） */}
        <TagGroup label="確認">
          {getSpecifiedSources(recipe).map((source) => (
            <SpecifiedFlourBadge key={source} source={source} />
          ))}
          {hasBakedReview(recipe) && <BakedBadge />}
        </TagGroup>
      </div>
      {brands.length > 0 && (
        // カード全体を覆うタイトルリンクより手前に出さないとタップできない。
        // タップ領域が近接するため、余白を広めに取って誤タップを防ぐ
        <ul className="relative z-10 mt-2 flex flex-wrap gap-x-3 gap-y-2">
          {brands.map((brand) => (
            <li key={brand.id}>
              <Link
                href={`/brands/${brand.id}`}
                className="inline-block text-xs text-amber-800 underline decoration-stone-300 underline-offset-2 hover:decoration-amber-800"
              >
                {brand.product_name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
