import { describe, expect, it } from "vitest";
import {
  EN_GUIDE_PATH,
  EN_GUIDE_SOURCES,
  getSourceNumber,
} from "../english-guide";

describe("英語ページ（海外向けの米粉パン紹介）", () => {
  it("英語ページは /en/ 配下に置く", () => {
    expect(EN_GUIDE_PATH.startsWith("/en/")).toBe(true);
  });

  it("出典はすべてhttpsで、IDが重複していない", () => {
    expect(EN_GUIDE_SOURCES.length).toBeGreaterThan(0);
    for (const source of EN_GUIDE_SOURCES) {
      expect(source.url.startsWith("https://")).toBe(true);
      expect(source.label.length).toBeGreaterThan(0);
    }
    const ids = EN_GUIDE_SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("getSourceNumber", () => {
  it("出典の並び順どおり1から番号を振る", () => {
    expect(getSourceNumber(EN_GUIDE_SOURCES[0].id)).toBe(1);
    expect(getSourceNumber(EN_GUIDE_SOURCES[1].id)).toBe(2);
  });
});
