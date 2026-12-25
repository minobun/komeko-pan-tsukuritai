import { describe, expect, it } from "vitest";
import { buildPageMetadata } from "../metadata";

describe("buildPageMetadata", () => {
  it("指定がなければ日本語ページとしてOGPを出す", () => {
    const metadata = buildPageMetadata({
      title: "このサイトについて",
      description: "説明",
      path: "/about",
    });
    expect(metadata.openGraph).toMatchObject({ locale: "ja_JP" });
  });

  it("英語ページはOGPのlocaleを英語にできる", () => {
    const metadata = buildPageMetadata({
      title: "What is Japanese rice flour bread?",
      description: "desc",
      path: "/en/rice-flour-bread",
      locale: "en_US",
    });
    expect(metadata.openGraph).toMatchObject({ locale: "en_US" });
    expect(metadata.alternates?.canonical).toBe("/en/rice-flour-bread");
  });
});
