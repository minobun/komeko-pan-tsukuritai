import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

// 呼び方はページの見出し・フッター・パンくずと揃える（issue #143）
export const NAV_ITEMS = [
  { href: "/recipes", label: "レシピから探す" },
  { href: "/brands", label: "米粉の銘柄から探す" },
  { href: "/about", label: "このサイトについて" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-amber-800 sm:text-xl"
        >
          {SITE_NAME}
        </Link>
        <nav aria-label="メインナビゲーション">
          <ul className="flex items-center gap-4 text-sm font-medium text-stone-600 sm:gap-6 sm:text-base">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="transition-colors hover:text-amber-800"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
