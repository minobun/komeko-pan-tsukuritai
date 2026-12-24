import Link from "next/link";
import type { BrandRecipe } from "@/lib/types";
import { BakedBadge } from "./baked-badge";
import { SpecifiedFlourBadge } from "./specified-flour-badge";
import { Tag, TagGroup } from "./tag";

/**
 * 銘柄詳細の逆引きレシピ1件。レシピ本文に記載がない（＝紐付けだけの）行は
 * 「作れるかも？」バッジでレシピ公式の銘柄と区別する（issue #67 / #94）。
 * 見た目はレシピ一覧のカードと揃え、タイトルを先、根拠は「確認」の行に置く（issue #143）
 */
export function BrandRecipeCard({ row }: { row: BrandRecipe }) {
  const { recipe, specified_source, result_memo, reviews } = row;
  if (!recipe) return null;
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="block rounded-lg border border-stone-200 bg-white p-4 transition-colors hover:border-stone-300"
    >
      <h3 className="font-semibold leading-snug text-stone-900">
        {recipe.title}
      </h3>
      <p className="mt-1 text-xs text-stone-500">
        {recipe.bread_type && <>{recipe.bread_type.name} ・ </>}
        {recipe.site_name} ／ {recipe.author_name}さん
      </p>
      <div className="mt-3">
        <TagGroup label="確認">
          {specified_source === null ? (
            <Tag tone="quiet">作れるかも？</Tag>
          ) : (
            <SpecifiedFlourBadge source={specified_source} />
          )}
          {reviews.length > 0 && <BakedBadge />}
        </TagGroup>
      </div>
      {result_memo && (
        <p className="mt-2 text-sm text-stone-600">実食メモ：{result_memo}</p>
      )}
    </Link>
  );
}
