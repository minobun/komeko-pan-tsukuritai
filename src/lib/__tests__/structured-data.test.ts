import { describe, expect, it } from "vitest";
import * as structuredData from "@/lib/structured-data";

describe("構造化データ", () => {
  it("銘柄はProductとして出さない（価格・評価がなく、Googleに必須項目不足と判定されるため）", () => {
    expect("buildBrandProductSchema" in structuredData).toBe(false);
  });

  it("パンくずは表示と同じ階層をBreadcrumbListで出す", () => {
    const schema = structuredData.buildBreadcrumbSchema([
      { name: "ホーム", path: "/" },
      { name: "米粉の銘柄から探す", path: "/brands" },
    ]);
    expect(schema["@type"]).toBe("BreadcrumbList");
    expect(schema.itemListElement.map((i) => i.position)).toEqual([1, 2]);
  });
});
