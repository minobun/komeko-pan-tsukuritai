import Link from "next/link";
import type { BrandRecipe } from "@/lib/types";
import { BakedBadge } from "./baked-badge";
import { SpecifiedFlourBadge } from "./specified-flour-badge";
import { Tag } from "./tag";

/**
 * 銘柄詳細の逆引きレシピ1件。レシピ本文に記載がない（＝紐付けだけの）行は
 * 「作れるかも？」バッジでレシピ公式の銘柄と区別する（issue #67 / #94）。
 */
export function BrandRecipeCard({ row }: { row: BrandRecipe }) {
  const { recipe, specified_source, result_memo, reviews } = row;
  if (!recipe) return null;
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="block rounded-lg border border-amber-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {recipe.bread_type && (
          <Tag>{recipe.bread_type.name}</Tag>
        )}
        {specified_source === null ? (
          <Tag tone="quiet">作れるかも？</Tag>
        ) : (
          <SpecifiedFlourBadge source={specified_source} />
        )}
        {reviews.length > 0 && <BakedBadge />}
      </div>
      <h3 className="mt-2 font-semibold leading-snug text-stone-900">
        {recipe.title}
      </h3>
      <p className="mt-1 text-xs text-stone-500">
        {recipe.site_name} ／ {recipe.author_name}さん
      </p>
      {result_memo && (
        <p className="mt-2 rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
          実食メモ：{result_memo}
        </p>
      )}
    </Link>
  );
}
