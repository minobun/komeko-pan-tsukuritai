/**
 * 全ページに付けるセキュリティヘッダー。next.config.ts の headers() から使う。
 *
 * CSPは埋め込み禁止（frame-ancestors）だけに絞っている。script-src 等まで
 * 絞るとVercel Analyticsや外部画像（銘柄・感想の写真）を壊しやすいため、
 * 必要になったら別途検討する。HSTSはVercelが既定で付けるので重ねない。
 */
export const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** next.config.ts の headers() が返すルール */
export function buildHeaderRules() {
  return [{ source: "/:path*", headers: SECURITY_HEADERS }];
}
