"use client";

// WBS 5.4 / issue #106: レシピ一覧の絞り込み（銘柄／パン種別／グルテンフリー／
// サイリウムなし／油なし／銘柄特定済み）。
// データはISRで全件取得済みのため、絞り込みはクライアント側で行い、
// 条件はURLクエリに同期して共有可能にする。
// 絞り込みの判定ロジックは src/lib/filters.ts 側に置く。

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { filterRecipes } from "@/lib/filters";
import { trackUsage } from "@/lib/usage-tracker";
import type { BreadType, Recipe } from "@/lib/types";
import { RecipeGrid } from "./recipe-grid";

/** 絞り込みに使う銘柄の選択肢（表示名つき） */
export type BrandOption = { id: string; name: string };

type Props = {
  recipes: Recipe[];
  breadTypes: BreadType[];
  brands: BrandOption[];
};

const selectClass =
  "rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-700";

export function RecipeFilters({ recipes, breadTypes, brands }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const brandId = searchParams.get("brand") ?? "";
  const breadType = searchParams.get("type") ?? "";
  const glutenFreeOnly = searchParams.get("gf") === "1";
  const psylliumFreeOnly = searchParams.get("pf") === "1";
  const oilFreeOnly = searchParams.get("of") === "1";
  const specifiedOnly = searchParams.get("sp") === "1";
  const hasFilter =
    brandId !== "" ||
    breadType !== "" ||
    glutenFreeOnly ||
    psylliumFreeOnly ||
    oilFreeOnly ||
    specifiedOnly;

  const filtered = useMemo(
    () =>
      filterRecipes(recipes, {
        brandId,
        breadType,
        glutenFreeOnly,
        psylliumFreeOnly,
        oilFreeOnly,
        specifiedOnly,
      }),
    [
      recipes,
      brandId,
      breadType,
      glutenFreeOnly,
      psylliumFreeOnly,
      oilFreeOnly,
      specifiedOnly,
    ],
  );

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  return (
    <div>
      {/* 画面を静かに保つため、常に見せるのは銘柄の絞り込みだけにし、残りは折りたたむ */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-sm text-stone-600">
          銘柄
          <select
            className={selectClass}
            value={brandId}
            onChange={(e) => {
              const value = e.target.value;
              updateParam("brand", value);
              // 利用価値の計測：銘柄で絞り込んだ（「すべて」に戻したときは数えない）
              if (value) trackUsage({ type: "brand_select", brandId: value });
            }}
          >
            <option value="">すべて</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
        </label>
        {hasFilter && (
          <button
            type="button"
            className="text-sm font-medium text-amber-800 hover:underline"
            onClick={() => router.replace(pathname, { scroll: false })}
          >
            条件をクリア
          </button>
        )}
      </div>
      <details className="mt-2 text-sm text-stone-600" open={Boolean(breadType || specifiedOnly || glutenFreeOnly || psylliumFreeOnly || oilFreeOnly)}>
        <summary className="cursor-pointer select-none text-stone-500">条件を追加する</summary>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="flex items-center gap-2 text-sm text-stone-600">
            パン種別
            <select
              className={selectClass}
              value={breadType}
              onChange={(e) => updateParam("type", e.target.value)}
            >
              <option value="">すべて</option>
              {breadTypes.map((type) => (
                <option key={type.id} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              className="size-4 accent-amber-800"
              checked={specifiedOnly}
              onChange={(e) => updateParam("sp", e.target.checked ? "1" : "")}
            />
            銘柄特定済み
          </label>
          {/* 3つとも「このレシピで使わないもの」で絞る。言い方と形を揃えて1つにまとめる */}
          <div
            role="group"
            aria-label="使わない材料"
            className="flex w-full flex-wrap items-center gap-x-4 gap-y-2"
          >
            <span className="text-sm text-stone-500">使わない材料</span>
            {[
              { key: "gf", label: "グルテン", checked: glutenFreeOnly },
              { key: "pf", label: "サイリウム", checked: psylliumFreeOnly },
              { key: "of", label: "油", checked: oilFreeOnly },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2 text-sm text-stone-600"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-amber-800"
                  checked={item.checked}
                  onChange={(e) =>
                    updateParam(item.key, e.target.checked ? "1" : "")
                  }
                />
                {item.label}
              </label>
            ))}
          </div>
        </div>
      </details>
      <p className="mt-3 text-sm text-stone-500">{filtered.length}件のレシピ</p>
      <div className="mt-3">
        <RecipeGrid recipes={filtered} />
      </div>
    </div>
  );
}
