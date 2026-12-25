import Link from "next/link";
import {
  EN_GUIDE_PATH,
  EN_GUIDE_SOURCES,
  getSourceNumber,
  type GuideSourceId,
} from "@/lib/english-guide";
import { buildPageMetadata } from "@/lib/metadata";

// 海外の人向けに、米粉パンを日本の家庭のパンとして紹介する英語ページ。
// 作り方は他の方のレシピなので本文は訳さず、元の動画へのリンクと運営者のメモだけを載せる。
// 本文の事実は EN_GUIDE_SOURCES の出典か、運営者が実際に焼いたときのメモに限る。

const RECOMMENDED_RECIPE_ID = "d2471089-2c14-491b-85ae-267a3582544c";
const RECOMMENDED_RECIPE_VIDEO_URL = "https://www.instagram.com/reel/DVVAtfgkiGE/";
const BREAD_FLOUR_BRAND_ID = "1b390dc8-9f34-4ca3-8a0d-66cd5d8cddca";

export const metadata = buildPageMetadata({
  title: "Japanese rice flour bread (komeko pan): a gluten-free loaf to bake at home",
  description:
    "What komeko pan is, why Japanese rice flour bread can rise without gluten or psyllium husk, how to choose rice flour, and notes from a home baker in Japan, including freezing and reheating.",
  path: EN_GUIDE_PATH,
  locale: "en_US",
});

function Cite({ id }: { id: GuideSourceId }) {
  const n = getSourceNumber(id);
  return (
    <sup className="ml-0.5">
      <a href={`#source-${n}`} className="text-amber-800 hover:underline">
        [{n}]
      </a>
    </sup>
  );
}

const linkClass =
  "text-amber-800 underline decoration-stone-300 underline-offset-2 hover:decoration-amber-800";

export default function RiceFlourBreadGuidePage() {
  return (
    // ヘッダー・フッターは日本語のままなので、英語の範囲だけ lang を付ける
    <article lang="en" className="max-w-3xl">
      <h1 className="text-2xl font-bold leading-snug text-stone-900">
        Japanese rice flour bread (komeko pan)
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        Komeko pan (米粉パン) is bread made from rice flour. This page
        introduces it as Japanese home baking. The loaf I bake about once a
        week is made with rice flour and no wheat. It uses no gluten, no
        psyllium husk and no oil.
      </p>
      <p className="mt-2 text-xs text-stone-500">
        Written by the operator of this site, who bakes rice flour bread at
        home. The rest of the site is in Japanese.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-stone-900">What komeko pan is</h2>
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">
          <p>
            Komeko (米粉) means rice flour. Since January 2018, rice flour sold
            in Japan can carry a label for what it is best used for: No. 1 for
            sweets and cooking, No. 2 for bread, and No. 3 for noodles.
            <Cite id="maff" />
          </p>
          <p>
            Rice has no gluten. Some bread rice flours have wheat gluten added,
            and when they do, the label has to say so.
            <Cite id="maff" /> The bread on this page uses none.
          </p>
          <p>
            Japan also certifies rice flour as &ldquo;non-gluten&rdquo; when it
            contains 1 ppm of gluten or less. That is stricter than the 20 ppm
            limit used for gluten-free labels in the US and the EU.
            <Cite id="maff" />
          </p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-stone-900">
          Why it rises without gluten or psyllium
        </h2>
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">
          <p>
            Wheat bread rises because gluten traps the gas from the yeast.
            Gluten-free breads often use psyllium husk or another thickener to
            do that job instead.
          </p>
          <p>
            Japanese researchers found that finely milled rice flour can do it
            on its own. Undamaged starch granules line the bubbles made by the
            yeast, like a stone wall, and keep them from collapsing.
            <Cite id="hiroshima" /> In their tests, the bread reached the volume
            they aimed for when the flour&rsquo;s damaged starch was 5% or
            less.
            <Cite id="naro" />
          </p>
          <p>
            How the rice is milled matters. Dry milling makes coarser flour with
            more damaged starch, while milling soaked rice makes fine flour with
            little damage.
            <Cite id="araki" /> This is why the choice of rice flour matters so
            much. With the recipe below, my loaf failed when I switched to a
            different rice flour.
          </p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-stone-900">
          Choosing rice flour where you live
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone-700">
          <li>
            Look for Japanese rice flour made for bread. On a Japanese bag, the
            words are パン用 (&ldquo;for bread&rdquo;).
          </li>
          <li>
            Don&rsquo;t use glutinous (sweet) rice flour, such as mochiko or
            shiratamako. Rice with little amylose makes loaves whose sides cave
            in, and glutinous rice has almost none.
            <Cite id="araki" />
          </li>
          <li>
            A rice flour that feels gritty is coarse, and coarse, dry-milled
            flour tends to have more damaged starch.
            <Cite id="araki" /> It is unlikely to rise well without a thickener.
          </li>
          <li>
            Some Japanese makers sell their rice flour outside Japan, and JETRO
            keeps a list of them.
            <Cite id="jetro" /> What you can buy depends on your country.
          </li>
          <li>
            The flour I use is{" "}
            <Link href={`/brands/${BREAD_FLOUR_BRAND_ID}`} className={linkClass}>
              Tomizawa Shoten&rsquo;s bread rice flour
            </Link>
            {" "}(富澤商店 九州産米(ミズホチカラ)パン用米粉), made from Mizuhochikara
            rice grown in Kyushu.
          </li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-stone-900">
          The loaf I bake every week
        </h2>
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">
          <p>
            I bake{" "}
            <a
              href={RECOMMENDED_RECIPE_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              a rice flour loaf with no oil and no psyllium, by Hase on
              Instagram ↗
            </a>
            . It is a video, so you can follow the steps without reading
            Japanese. The recipe is Hase&rsquo;s work, so I don&rsquo;t
            translate it here. These are my notes from baking it.
          </p>
        </div>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone-700">
          <li>
            <span className="font-semibold">Sugar:</span> I use 40 g instead of
            the recipe&rsquo;s 50 g, and it still works.
          </li>
          <li>
            <span className="font-semibold">Rising:</span> the rise is short,
            about 15 minutes at 40°C. I change the time depending on how much
            yeast I use, since I have made it with both 6 g and 3 g.
          </li>
          <li>
            <span className="font-semibold">Baking:</span> the recipe bakes in
            a preheated oven, first at 180°C for 40 minutes and then at 210°C. I
            keep the 210°C part short, about 15 minutes, but this probably
            depends on your pan.
          </li>
          <li>
            <span className="font-semibold">When it failed:</span> when the
            dough rose too long, only the middle of the loaf collapsed. It also
            failed when I used a different rice flour.
          </li>
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-stone-700">
          My notes in Japanese are on{" "}
          <Link href={`/recipes/${RECOMMENDED_RECIPE_ID}`} className={linkClass}>
            this recipe&rsquo;s page
          </Link>
          .
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-stone-900">
          Freeze it, then warm it in the microwave
        </h2>
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">
          <p>
            I slice the loaf and freeze it. Warmed in the microwave, it comes
            out soft and fluffy with a chewy, mochi-like bite, and I think it
            is even better this way. It amazes me that a loaf with no gluten and
            no psyllium can taste this good.
          </p>
          <p>
            I don&rsquo;t toast it, so if you want crisp toast, this loaf may
            not be for you. I haven&rsquo;t kept it frozen for longer than a
            week, so I can&rsquo;t say how it tastes after that.
          </p>
        </div>
      </section>

      <section className="mt-10 border-t border-stone-200 pt-6">
        <h2 className="text-base font-bold text-stone-900">Sources</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-stone-600">
          {EN_GUIDE_SOURCES.map((source, i) => (
            <li key={source.id} id={`source-${i + 1}`}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-amber-800 hover:underline"
              >
                {source.label} ↗
              </a>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
