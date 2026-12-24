// /llms.txt: AI検索・AIアシスタント向けのサイト案内（https://llmstxt.org）
// 銘柄とレシピの索引をDBから組み立てる。一覧ページと同じ間隔で更新する。
import { buildLlmsTxt } from "@/lib/ai-summary";
import { getFlourBrands, getRecipes } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const revalidate = 300;

export async function GET() {
  const [recipes, brands] = await Promise.all([getRecipes(), getFlourBrands()]);
  return new Response(buildLlmsTxt({ siteUrl: SITE_URL, recipes, brands }), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
