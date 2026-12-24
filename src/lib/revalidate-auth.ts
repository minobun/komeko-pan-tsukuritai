import { createHash, timingSafeEqual } from "node:crypto";

/**
 * 手動再検証API（POST /api/revalidate）の認証。
 * シークレットは `Authorization: Bearer <REVALIDATE_SECRET>` で受け取る。
 * URLのクエリはアクセスログやプロキシに残りやすいため使わない。
 * 比較は長さに依存しないよう両方をハッシュしてから定数時間で行う。
 */
export function isAuthorizedRevalidateRequest(
  headers: Headers,
  secret: string | undefined,
): boolean {
  if (!secret) return false;

  const match = /^Bearer (.+)$/.exec(headers.get("authorization") ?? "");
  if (!match) return false;

  const given = createHash("sha256").update(match[1]).digest();
  const expected = createHash("sha256").update(secret).digest();
  return timingSafeEqual(given, expected);
}
