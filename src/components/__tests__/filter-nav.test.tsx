// レシピ一覧の「使わない材料」の絞り込みと、スマホ幅のメニュー名
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecipeFilters } from "../recipe-filters";
import { NAV_ITEMS, SiteHeader } from "../site-header";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/recipes",
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(cleanup);

describe("RecipeFilters の使わない材料", () => {
  it("グルテン・サイリウム・油を同じ形のチェックで1つにまとめる", () => {
    render(<RecipeFilters recipes={[]} breadTypes={[]} brands={[]} />);
    const group = screen.getByRole("group", { name: "使わない材料" });
    const boxes = within(group).getAllByRole("checkbox");
    expect(boxes.map((box) => box.closest("label")?.textContent)).toEqual([
      "グルテン",
      "サイリウム",
      "油",
    ]);
    expect(screen.queryByText("グルテンフリーのみ")).toBeNull();
  });
});

describe("SiteHeader", () => {
  it("スマホ幅用の短い名前と、広い画面用の名前を両方持つ", () => {
    render(<SiteHeader />);
    for (const item of NAV_ITEMS) {
      const link = screen.getByRole("link", { name: new RegExp(item.label) });
      expect(link.textContent).toContain(item.shortLabel);
    }
  });

  it("短い名前は1段に収まる長さにする（3つで全角10文字まで）", () => {
    const total = NAV_ITEMS.reduce((n, item) => n + item.shortLabel.length, 0);
    expect(total).toBeLessThanOrEqual(10);
  });
});
