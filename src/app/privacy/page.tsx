import Link from "next/link";
import { UsageOptOutToggle } from "@/components/usage-opt-out-toggle";
import { buildPageMetadata } from "@/lib/metadata";
import { EXTERNAL_TRANSMISSIONS, PRIVACY_UPDATED_AT } from "@/lib/privacy";
import { SITE_NAME } from "@/lib/site";

export const metadata = buildPageMetadata({
  title: "プライバシーポリシー",
  description: `${SITE_NAME}が送信・保存する情報（アクセス解析・利用状況の計測）と、その送信を止める方法。`,
  path: "/privacy",
});

const sectionTitle = "text-lg font-bold text-stone-900";
const body = "mt-2 space-y-2 text-sm leading-relaxed text-stone-700";

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl">
      <h1 className="text-2xl font-bold text-stone-900">プライバシーポリシー</h1>
      <p className="mt-2 text-xs text-stone-500">最終更新日：{PRIVACY_UPDATED_AT}</p>

      <section className="mt-8">
        <h2 className={sectionTitle}>集めない情報</h2>
        <div className={body}>
          <p>
            {SITE_NAME}
            は個人運営のサイトです。会員登録やログインはなく、お名前・メールアドレス・住所などをこのサイトで入力していただくことはありません。
          </p>
          <p>
            このサイトはCookieを使っていません。IPアドレスやブラウザの種類を、運営者のデータベースに保存することもありません。
          </p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className={sectionTitle}>外部に送信している情報</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-700">
          ページを開いたときや操作したときに、次の情報をお使いのブラウザから外部のサービスへ送信しています。どちらも個人を特定するためには使いません。
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm text-stone-700">
            <thead>
              <tr className="border-b border-stone-200 text-xs text-stone-500">
                <th scope="col" className="py-2 pr-3 font-medium">送信先</th>
                <th scope="col" className="py-2 pr-3 font-medium">送信する情報</th>
                <th scope="col" className="py-2 font-medium">目的</th>
              </tr>
            </thead>
            <tbody>
              {EXTERNAL_TRANSMISSIONS.map((row) => (
                <tr key={row.service} className="border-b border-stone-100 align-top">
                  <th scope="row" className="py-3 pr-3 font-medium text-stone-800">
                    {row.service}
                  </th>
                  <td className="py-3 pr-3">{row.data}</td>
                  <td className="py-3">{row.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone-700">
          <li>
            タブごとの乱数IDは、同じ操作を二重に数えないため、またページを移る流れを集計するために使います。ブラウザのタブを閉じると消え、別のタブや別の日の閲覧とは結びつきません。
          </li>
          <li>
            通信の仕組み上、送信先のサービスにはIPアドレスやブラウザの情報が届き、各サービスが運用のために一定期間記録することがあります。運営者はこれを集計に使いません。各サービスでの扱いは、それぞれのプライバシーポリシーをご覧ください。
          </li>
          <li>
            集計した結果は、掲載内容の改善にだけ使います。第三者に販売・提供することはありません。
          </li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className={sectionTitle}>送信を止める</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-700">
          上の表の送信は、ここで止められます。止めても、サイトはそのまま使えます。ブラウザで追跡拒否（Global Privacy Control または Do Not Track）を有効にしている場合も、送信しません。
        </p>
        <div className="mt-4">
          <UsageOptOutToggle />
        </div>
      </section>

      <section className="mt-8">
        <h2 className={sectionTitle}>ブラウザに保存するもの</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-700">
          Cookieの代わりに、ブラウザの保存領域に次のものだけを置きます。消したいときは、ブラウザの設定からこのサイトのデータを削除してください。
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone-700">
          <li>
            タブごとの乱数IDと、送信済みの操作の印（sessionStorage。タブを閉じると消えます）
          </li>
          <li>
            「作ってみた？」に答えたレシピとその答え（localStorage。同じ質問を二度しないため。送信しません）
          </li>
          <li>送信を止める設定（localStorage。送信しません）</li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className={sectionTitle}>外部サイトへのリンク</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-700">
          レシピ・メーカー・購入先・お問い合わせフォームなどのリンクを押すと、そのサイトへ移動します。移動先での情報の扱いは、各サイトのプライバシーポリシーに従います。購入リンクについては
          <Link href="/about" className="text-amber-800 hover:underline">
            このサイトについて
          </Link>
          の「広告表記」をご覧ください。
        </p>
      </section>

      <section className="mt-8">
        <h2 className={sectionTitle}>お問い合わせ・改定</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-700">
          このポリシーについてのお問い合わせは、
          <Link href="/about" className="text-amber-800 hover:underline">
            このサイトについて
          </Link>
          のお問い合わせ窓口からお寄せください。内容を変えたときは、このページで最終更新日とともにお知らせします。
        </p>
      </section>
    </article>
  );
}
