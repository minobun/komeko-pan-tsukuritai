// 全ページに付けるセキュリティヘッダーの仕様
import { describe, expect, it } from "vitest";
import { SECURITY_HEADERS, buildHeaderRules } from "../security-headers";

function valueOf(key: string): string | undefined {
  return SECURITY_HEADERS.find((h) => h.key === key)?.value;
}

describe("セキュリティヘッダー", () => {
  it("MIMEタイプの推測を禁止する", () => {
    expect(valueOf("X-Content-Type-Options")).toBe("nosniff");
  });

  it("他サイトへの埋め込み（クリックジャッキング）を禁止する", () => {
    expect(valueOf("X-Frame-Options")).toBe("DENY");
    expect(valueOf("Content-Security-Policy")).toBe("frame-ancestors 'none'");
  });

  it("外部サイトへはオリジンだけを送る", () => {
    expect(valueOf("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("使わないブラウザ機能（カメラ・マイク・位置情報）を無効にする", () => {
    expect(valueOf("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
  });

  it("全パスに適用するルールを返す", () => {
    expect(buildHeaderRules()).toEqual([
      { source: "/:path*", headers: SECURITY_HEADERS },
    ]);
  });
});
