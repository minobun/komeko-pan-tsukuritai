"use client";

// レシピ詳細の「このレシピで作った感想」セクション（issue #66）。
// レシピに記載のある米粉とは別に、実際に作った感想を銘柄フィルターつきで表示する。
// 絞り込みの判定ロジックは src/lib/filters.ts 側に置く。

import Link from "next/link";
import { useMemo, useState } from "react";
import { filterReviewEntriesByBrand } from "@/lib/filters";
import { formatBrandName, type ReviewEntry } from "@/lib/types";
import { Tag } from "./tag";

/** 感想で使った米粉と、レシピに記載のある米粉との関係 */
function relationToRecipe(brandId: string, listedBrandIds: string[]): string {
  if (listedBrandIds.length === 0) return "レシピに米粉の記載なし";
  return listedBrandIds.includes(brandId) ? "レシピと同じ米粉" : "レシピとは別の米粉";
}

export function RecipeReviewList({
  entries,
  listedBrandIds,
}: {
  entries: ReviewEntry[];
  /** レシピに記載のある米粉の銘柄ID。感想の米粉がレシピと同じかを示すのに使う */
  listedBrandIds: string[];
}) {
  const [brandId, setBrandId] = useState("");

  // フィルター候補は感想で実際に使われた銘柄だけ（重複除去）
  const brandOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const entry of entries) {
      if (entry.brand && !seen.has(entry.brand.id)) {
        seen.set(entry.brand.id, formatBrandName(entry.brand));
      }
    }
    return Array.from(seen, ([id, label]) => ({ id, label }));
  }, [entries]);

  const filtered = filterReviewEntriesByBrand(entries, brandId);

  if (entries.length === 0) {
    return (
      <p className="mt-3 text-sm text-stone-500">
        このレシピで作った感想はまだありません。
      </p>
    );
  }

  return (
    <div>
      {brandOptions.length > 1 && (
        <label className="mt-3 flex items-center gap-2 text-sm text-stone-600">
          使った銘柄
          <select
            className="rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-700"
            value={brandId}
            onChange={(e) => setBrandId(e.target.value)}
          >
            <option value="">すべて</option>
            {brandOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {filtered.length === 0 ? (
        <p className="mt-3 text-sm text-stone-500">
          この銘柄で作った感想はまだありません。
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {filtered.map((entry) => (
            <li
              key={entry.review.id}
              className="rounded-lg border border-stone-200 bg-white p-4"
            >
              {/* スマホでも「誰が・どの米粉で」を言葉で読めるよう、タグではなく文で出す（issue #148） */}
              <p className="text-sm font-semibold text-stone-900">
                {entry.review.author_type === "operator"
                  ? "運営者の感想"
                  : `${entry.review.author_name}さんの感想`}
              </p>
              {entry.brand && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-600">
                  <span>
                    <span className="text-stone-500">使った米粉：</span>
                    <Link
                      href={`/brands/${entry.brand.id}`}
                      className="text-amber-800 underline decoration-stone-300 underline-offset-2 hover:decoration-amber-800"
                    >
                      {formatBrandName(entry.brand)}
                    </Link>
                  </span>
                  <Tag tone="quiet">{relationToRecipe(entry.brand.id, listedBrandIds)}</Tag>
                </div>
              )}
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-stone-700">
                {entry.review.body}
              </p>
              {entry.review.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={entry.review.image_url}
                  alt="焼いたときの写真"
                  loading="lazy"
                  className="mt-2 max-h-80 w-full rounded-md object-contain"
                />
              )}
              {entry.review.flour_tips && (
                <p className="mt-2 border-l-2 border-stone-200 pl-3 text-sm text-stone-600">
                  <span className="text-stone-500">米粉の工夫：</span>
                  {entry.review.flour_tips}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
