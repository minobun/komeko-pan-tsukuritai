// 手動再検証API（POST /api/revalidate）の認証。
// シークレットはURLのクエリではなく Authorization ヘッダー（Bearer）で受け取る。
// URLはアクセスログ等に残りやすいため。
import { describe, expect, it } from "vitest";
import { isAuthorizedRevalidateRequest } from "../revalidate-auth";

const SECRET = "s3cret-value";

function headersWith(authorization?: string): Headers {
  const h = new Headers();
  if (authorization !== undefined) h.set("authorization", authorization);
  return h;
}

describe("isAuthorizedRevalidateRequest", () => {
  it("Bearer で正しいシークレットが来たら許可する", () => {
    expect(isAuthorizedRevalidateRequest(headersWith(`Bearer ${SECRET}`), SECRET)).toBe(true);
  });

  it("シークレットが違えば拒否する", () => {
    expect(isAuthorizedRevalidateRequest(headersWith("Bearer wrong"), SECRET)).toBe(false);
  });

  it("長さが違うシークレットも拒否する", () => {
    expect(isAuthorizedRevalidateRequest(headersWith(`Bearer ${SECRET}x`), SECRET)).toBe(false);
  });

  it("Authorization ヘッダーがなければ拒否する", () => {
    expect(isAuthorizedRevalidateRequest(headersWith(), SECRET)).toBe(false);
  });

  it("Bearer 以外の形式は拒否する", () => {
    expect(isAuthorizedRevalidateRequest(headersWith(SECRET), SECRET)).toBe(false);
  });

  it("サーバー側のシークレットが未設定なら常に拒否する", () => {
    expect(isAuthorizedRevalidateRequest(headersWith("Bearer "), undefined)).toBe(false);
    expect(isAuthorizedRevalidateRequest(headersWith("Bearer "), "")).toBe(false);
  });
});
