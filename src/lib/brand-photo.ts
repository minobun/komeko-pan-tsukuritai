/**
 * 銘柄写真の撮影者の表示。
 *
 * public配下（サイト内のパス）に置く写真は、運営者が自分で撮ったものだけにする
 * （spec §6、docs/adding-recipes.md「保存しないもの」）。そのためサイト内の写真には
 * 「運営者が撮影」と添える。外部URLの画像は撮影者が分からないので何も添えない。
 */
export function getBrandPhotoCredit(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  const isSitePath = imageUrl.startsWith("/") && !imageUrl.startsWith("//");
  return isSitePath ? "運営者が撮影" : null;
}
