import Link from "next/link";
import { EN_GUIDE_PATH } from "@/lib/english-guide";
import { SITE_NAME } from "@/lib/site";
import { NAV_ITEMS } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-stone-500 sm:px-6">
        <p>
          当サイトのレシピと米粉銘柄の紐付け情報は、運営者による独自調査（レシピ内の目視確認）に基づくものです。レシピ本文・写真は転載せず、各レシピサイトへのリンクを掲載しています。
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <ul className="flex flex-wrap gap-4">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-amber-800">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/privacy" className="hover:text-amber-800">
                プライバシーポリシー
              </Link>
            </li>
            {/* 海外向けの英語ページ（日本語のナビとは分けて置く） */}
            <li>
              <Link href={EN_GUIDE_PATH} lang="en" className="hover:text-amber-800">
                English
              </Link>
            </li>
          </ul>
          <p>© {new Date().getFullYear()} {SITE_NAME}</p>
        </div>
      </div>
    </footer>
  );
}
