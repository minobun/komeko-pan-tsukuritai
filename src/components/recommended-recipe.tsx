import Link from "next/link";
import {
  formatBrandName,
  getIngredientLabels,
  getOperatorPhotoUrl,
  getSpecifiedBrands,
  isGlutenFree,
  type RecommendedRecipe,
} from "@/lib/types";
import { OutboundRecipeLink } from "./outbound-recipe-link";
import { Tag, TagGroup } from "./tag";

/**
 * トップの「運営者のおすすめ」。どれを出すかは recipes.recommend_note で決める
 * （data/recipes.json を直すPRで切り替えられる）。色は3トーン＋アクセントの範囲に収める
 */
export function RecommendedRecipeCard({ recipe }: { recipe: RecommendedRecipe }) {
  const brands = getSpecifiedBrands(recipe);
  const photoUrl = getOperatorPhotoUrl(recipe);
  return (
    <section
      aria-labelledby="recommended-heading"
      className="max-w-3xl rounded-lg border border-stone-200 bg-white p-5"
    >
      <h2
        id="recommended-heading"
        className="text-sm font-semibold text-amber-800"
      >
        運営者のおすすめ
      </h2>
      {photoUrl && (
        <figure className="mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt={`運営者が焼いた${recipe.title}`}
            loading="lazy"
            className="aspect-[4/3] w-full rounded-md object-cover sm:max-w-md"
          />
          <figcaption className="mt-1 text-xs text-stone-500">
            運営者が焼いたもの
          </figcaption>
        </figure>
      )}
      <h3 className="mt-2 text-lg font-bold leading-snug text-stone-900">
        <Link href={`/recipes/${recipe.id}`} className="hover:underline">
          {recipe.title}
        </Link>
      </h3>
      <p className="mt-1 text-xs text-stone-500">
        {recipe.bread_type && <>{recipe.bread_type.name} ・ </>}
        {recipe.site_name} ／ {recipe.author_name}さん
      </p>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        {recipe.recommend_note}
      </p>
      {/* 運営者が実際に作ったときの記録。リンク集にはない、このサイトだけの中身 */}
      {recipe.memo && (
        <p className="mt-3 border-l-2 border-stone-200 pl-3 text-sm leading-relaxed text-stone-700">
          <span className="text-stone-500">作ったときのメモ：</span>
          {recipe.memo}
        </p>
      )}
      {brands.length > 0 && (
        <p className="mt-3 text-sm text-stone-600">
          <span className="text-stone-500">使った米粉：</span>
          {brands.map((brand, i) => (
            <span key={brand.id}>
              {i > 0 && "、"}
              <Link
                href={`/brands/${brand.id}`}
                className="text-amber-800 underline decoration-stone-300 underline-offset-2 hover:decoration-amber-800"
              >
                {formatBrandName(brand)}
              </Link>
            </span>
          ))}
        </p>
      )}
      <div className="mt-3">
        <TagGroup label="材料">
          {isGlutenFree(recipe) && <Tag>グルテンフリー</Tag>}
          {getIngredientLabels(recipe, "card").map((item) => (
            <Tag key={item.key} tone={item.unknown ? "quiet" : "neutral"}>
              {item.text}
            </Tag>
          ))}
        </TagGroup>
      </div>
      <OutboundRecipeLink
        recipeId={recipe.id}
        href={recipe.url}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-800 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-900"
      >
        {recipe.site_name}でレシピを見る ↗
      </OutboundRecipeLink>
    </section>
  );
}
