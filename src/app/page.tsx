import Link from "next/link";
import { BrandListItem } from "@/components/brand-list-item";
import { GlossaryTerm } from "@/components/glossary-term";
import { JsonLd } from "@/components/json-ld";
import { RecipeCard } from "@/components/recipe-card";
import { RecommendedRecipeCard } from "@/components/recommended-recipe";
import {
  getFeaturedBrands,
  getLatestRecipes,
  getRecommendedRecipes,
} from "@/lib/data";
import { buildWebSiteSchema } from "@/lib/structured-data";
import { pickBakedRecipesFirst } from "@/lib/types";

// ISR: ビルド時＋5分ごと（または手動revalidate）にのみDBへアクセスする
export const revalidate = 300;

function SectionHeading({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex max-w-3xl items-baseline justify-between">
      <h2 className="text-xl font-bold text-stone-900">{title}</h2>
      <Link
        href={href}
        className="text-sm font-medium text-amber-800 hover:underline"
      >
        {linkLabel} →
      </Link>
    </div>
  );
}

export default async function Home() {
  const [latestRecipes, featuredBrands, recommended] = await Promise.all([
    // 試作済みを優先して選ぶため、多めに取ってから絞る
    getLatestRecipes(30),
    getFeaturedBrands(4),
    getRecommendedRecipes(1),
  ]);

  const topRecipes = pickBakedRecipesFirst(latestRecipes, 3);

  return (
    <div className="space-y-12">
      <JsonLd data={buildWebSiteSchema()} />
      {/* 画面全体の色数を抑えるため、ヒーローも白地にする。
          文章は2文に絞り、スマホでも1画面目にレシピが見えるようにする（issue #143） */}
      <section className="rounded-xl border border-stone-200 bg-white px-5 py-7 sm:px-10 sm:py-9">
        <h1 className="text-2xl font-bold leading-snug text-stone-900 sm:text-3xl">
          米粉パンのレシピを、「米粉の銘柄」から探せるサイト
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-stone-600 sm:text-base">
          米粉は銘柄によって
          <GlossaryTerm id="water_absorption" />
          などの性質が違い、同じレシピでも仕上がりが変わります。家にある米粉から、作れるレシピを探せます（レシピはすべて外部サイトへのリンクです）。
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {/* 入口は「レシピから」「米粉の銘柄から」の2つだけにし、同じ重さで並べる */}
          <Link
            href="/recipes"
            className="rounded-full border border-amber-800 bg-white px-5 py-2 text-sm font-semibold text-amber-800 transition-colors hover:bg-stone-50"
          >
            レシピから探す
          </Link>
          <Link
            href="/brands"
            className="rounded-full border border-amber-800 bg-white px-5 py-2 text-sm font-semibold text-amber-800 transition-colors hover:bg-stone-50"
          >
            米粉の銘柄から探す
          </Link>
        </div>
      </section>

      {recommended[0] && <RecommendedRecipeCard recipe={recommended[0]} />}

      <section>
        <SectionHeading
          title="運営者が試作したレシピ"
          href="/recipes"
          linkLabel="レシピをすべて見る"
        />
        {topRecipes.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">
            レシピは準備中です。もうしばらくお待ちください。
          </p>
        ) : (
          // 一覧ページと同じ縦1列で並べ、カードの見え方を揃える（issue #143）
          <ul className="mt-4 flex max-w-3xl flex-col gap-3">
            {topRecipes.map((recipe) => (
              <li key={recipe.id}>
                <RecipeCard recipe={recipe} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionHeading
          title="注目の米粉銘柄"
          href="/brands"
          linkLabel="銘柄をすべて見る"
        />
        {featuredBrands.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">
            銘柄情報は準備中です。もうしばらくお待ちください。
          </p>
        ) : (
          // 件数が少なくても横が空かないよう、銘柄一覧と同じ縦1列で並べる（issue #143）
          <ul className="mt-4 flex max-w-3xl flex-col gap-3">
            {featuredBrands.map((brand) => (
              <li key={brand.id}>
                <BrandListItem brand={brand} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
