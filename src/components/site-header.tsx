import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

// 呼び方はページの見出し・フッター・パンくずと揃える（issue #143）
// 768px未満ではサイト名と1段に並ぶよう、短い名前（shortLabel）を出す
export const NAV_ITEMS = [
  { href: "/recipes", label: "レシピから探す", shortLabel: "レシピ" },
  { href: "/brands", label: "米粉の銘柄から探す", shortLabel: "米粉の銘柄" },
  { href: "/about", label: "このサイトについて", shortLabel: "概要" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4 sm:gap-x-6 sm:px-6">
        <Link
          href="/"
          className="whitespace-nowrap text-base font-bold tracking-tight text-amber-800 md:text-xl"
        >
          {SITE_NAME}
        </Link>
        <nav aria-label="メインナビゲーション">
          <ul className="flex items-center gap-3 whitespace-nowrap text-[13px] font-medium text-stone-600 md:gap-6 md:text-base">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-label={item.label}
                  className="transition-colors hover:text-amber-800"
                >
                  <span className="md:hidden">{item.shortLabel}</span>
                  <span className="hidden md:inline">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
