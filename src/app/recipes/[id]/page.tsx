import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BakedBadge } from "@/components/baked-badge";
import { JsonLd } from "@/components/json-ld";
import { MadeItPrompt } from "@/components/made-it-prompt";
import { OutboundRecipeLink } from "@/components/outbound-recipe-link";
import { RecipeReviewList } from "@/components/recipe-review-list";
import { SpecifiedFlourBadge } from "@/components/specified-flour-badge";
import { Tag, TagGroup } from "@/components/tag";
import { TrackUsage } from "@/components/track-usage";
import { getRecipeById, getRecipes } from "@/lib/data";
import { buildPageMetadata } from "@/lib/metadata";
import {
  buildBreadcrumbSchema,
  buildRecipeBrandListSchema,
} from "@/lib/structured-data";
import {
  formatBrandName,
  getListedFlours,
  getIngredientLabels,
  getReviewEntries,
  hasBakedReview,
  isGlutenFree,
  isMemoRepeatedInReviews,
} from "@/lib/types";

export const revalidate = 300;

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const recipes = await getRecipes();
  return recipes.map((recipe) => ({ id: recipe.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const recipe = await getRecipeById(id);
  if (!recipe) {
    return { title: "レシピが見つかりません", robots: { index: false } };
  }

  // 「使用米粉」と名乗れるのはレシピ自身が記載している銘柄だけ。独自に紐付けた
  //  銘柄（作れるかも？）はレシピが使っているとは限らないので含めない（issue #94）
  const brandNames = getListedFlours(recipe)
    .flatMap((f) => (f.brand ? [f.brand.product_name] : []))
    .join("・");
  const breadType = recipe.bread_type?.name;
  const hasBaked = hasBakedReview(recipe);

  return buildPageMetadata({
    title: brandNames
      ? `${recipe.title}｜使用米粉: ${brandNames}`
      : recipe.title,
    description: [
      `${recipe.site_name}掲載の${breadType ?? "米粉パン"}レシピ「${recipe.title}」（${recipe.author_name}さん）で使われている米粉銘柄`,
      brandNames && `（${brandNames}）`,
      "と検証状況のまとめ。",
      hasBaked && "運営者が実際に焼いて確認した実食メモつき。",
    ]
      .filter(Boolean)
      .join(""),
    path: `/recipes/${recipe.id}`,
    type: "article",
  });
}

export default async function RecipeDetailPage({ params }: Props) {
  const { id } = await params;
  const recipe = await getRecipeById(id);
  if (!recipe) notFound();

  const listedFlours = getListedFlours(recipe);
  const reviewEntries = getReviewEntries(recipe);
  // 運営者コメントが感想と同じ文なら、感想側だけを出す（issue #143）
  const showMemo =
    recipe.memo !== null &&
    recipe.memo !== "" &&
    !isMemoRepeatedInReviews(
      recipe.memo,
      reviewEntries.map((entry) => entry.review.body),
    );

  return (
    <article>
      <TrackUsage event={{ type: "recipe_view", recipeId: recipe.id }} />
      <JsonLd data={buildRecipeBrandListSchema(recipe)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "ホーム", path: "/" },
          { name: "レシピから探す", path: "/recipes" },
          { name: recipe.title, path: `/recipes/${recipe.id}` },
        ])}
      />
      <nav className="text-xs text-stone-500" aria-label="パンくず">
        <Link href="/recipes" className="hover:text-amber-800">
          レシピから探す
        </Link>
        <span className="mx-1">/</span>
        <span>{recipe.title}</span>
      </nav>

      {/* 1画面目は「何のレシピか・材料の特徴・レシピを見るボタン」だけに絞る */}
      <h1 className="mt-4 text-2xl font-bold leading-snug text-stone-900">
        {recipe.title}
      </h1>
      <p className="mt-1 text-sm text-stone-500">
        {recipe.bread_type && <>{recipe.bread_type.name} ・ </>}
        {recipe.site_name} ／ {recipe.author_name}さん
      </p>
      <div className="mt-3">
        <TagGroup label="材料">
        {isGlutenFree(recipe) && <Tag>グルテンフリー</Tag>}
        {getIngredientLabels(recipe, "detail").map((item) => (
          <Tag key={item.key} tone={item.unknown ? "quiet" : "neutral"}>
            {item.text}
          </Tag>
        ))}
        </TagGroup>
      </div>

      <div className="mt-5">
        <OutboundRecipeLink
          recipeId={recipe.id}
          href={recipe.url}
          className="inline-flex items-center gap-2 rounded-full bg-amber-800 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-900"
        >
          {recipe.site_name}でレシピを見る ↗
        </OutboundRecipeLink>
      </div>

      {showMemo && (
        // 誰の発言か分かるよう「運営者のコメント」であることを明示する（issue #66）
        <p className="mt-5 border-l-2 border-stone-200 pl-3 text-sm leading-relaxed text-stone-700">
          <span className="text-stone-500">運営者のコメント：</span>
          {recipe.memo}
        </p>
      )}

      {/* レシピに記載のある米粉と、作った感想は性質が異なる情報なので
          別セクションに分けて表示する（issue #66） */}
      <section className="mt-10">
        <h2 className="text-lg font-bold text-stone-900">
          レシピに記載のある米粉
        </h2>
        {listedFlours.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">
            レシピに記載のある銘柄は確認できていません（調査中の場合があります）。
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {listedFlours.map((flour, index) => {
              const tags = flour.tags.flatMap((t) => (t.tag ? [t.tag] : []));
              return (
                <li
                  key={flour.brand?.id ?? index}
                  className="border-b border-stone-100 pb-3 last:border-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {flour.brand ? (
                      <Link
                        href={`/brands/${flour.brand.id}`}
                        className="font-semibold text-amber-800 hover:underline"
                      >
                        {formatBrandName(flour.brand)}
                      </Link>
                    ) : (
                      <span className="font-semibold text-stone-500">
                        銘柄情報なし
                      </span>
                    )}
                    <SpecifiedFlourBadge source={flour.source} />
                    {flour.reviews.length > 0 && <BakedBadge />}
                    {flour.brand?.is_discontinued === true && (
                      <Tag tone="notice">廃番</Tag>
                    )}
                    {flour.brand?.is_discontinued === null && (
                      <Tag tone="quiet">販売状況不明</Tag>
                    )}
                  </div>
                  {flour.result_memo && (
                    <p className="mt-1 text-sm text-stone-600">
                      実食メモ：{flour.result_memo}
                    </p>
                  )}
                  {tags.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <li
                          key={tag.id}
                          className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600"
                        >
                          #{tag.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-xs text-stone-500">
          銘柄の紐付けは運営者による独自調査（レシピ内の目視確認）に基づきます。誤りのご指摘は
          <Link href="/about" className="text-amber-800 hover:underline">
            お問い合わせ窓口
          </Link>
          までお寄せください。
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-stone-900">
          このレシピで作った感想
        </h2>
        <RecipeReviewList
          entries={reviewEntries}
          listedBrandIds={listedFlours.flatMap((f) => (f.brand ? [f.brand.id] : []))}
        />
      </section>

      {/* 1画面目は絞ったまま、作った人が感想の近くで答えられる位置に置く */}
      <MadeItPrompt recipeId={recipe.id} />
    </article>
  );
}
