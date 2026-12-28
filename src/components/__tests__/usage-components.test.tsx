// 利用価値の計測（README「利用価値の計測」）をする部品
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { trackUsage } from "@/lib/usage-tracker";
import { MadeItPrompt } from "../made-it-prompt";
import { OutboundRecipeLink } from "../outbound-recipe-link";
import { RecipeFilters } from "../recipe-filters";
import { TrackUsage } from "../track-usage";

vi.mock("@/lib/usage-tracker", () => ({ trackUsage: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/recipes",
  useSearchParams: () => new URLSearchParams(),
}));

const tracked = vi.mocked(trackUsage);

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  tracked.mockClear();
});

describe("TrackUsage", () => {
  it("表示したときに1回だけ送り、同じ内容の再描画では送り直さない", () => {
    const { rerender } = render(
      <TrackUsage event={{ type: "recipe_view", recipeId: "r1" }} />,
    );
    rerender(<TrackUsage event={{ type: "recipe_view", recipeId: "r1" }} />);
    expect(tracked).toHaveBeenCalledTimes(1);
    expect(tracked).toHaveBeenCalledWith({ type: "recipe_view", recipeId: "r1" });

    rerender(<TrackUsage event={{ type: "recipe_view", recipeId: "r2" }} />);
    expect(tracked).toHaveBeenCalledTimes(2);
  });
});

describe("OutboundRecipeLink", () => {
  it("普通の外部リンクとして開き、押したことだけを送る", () => {
    render(
      <OutboundRecipeLink recipeId="r1" href="https://example.com/recipe">
        レシピを見る
      </OutboundRecipeLink>,
    );
    const link = screen.getByRole("link", { name: "レシピを見る" });
    expect(link.getAttribute("href")).toBe("https://example.com/recipe");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(tracked).not.toHaveBeenCalled();

    fireEvent.click(link);
    expect(tracked).toHaveBeenCalledWith({ type: "outbound_click", recipeId: "r1" });
  });

  it("中ボタンで開いたときも送る", () => {
    render(
      <OutboundRecipeLink recipeId="r1" href="https://example.com/recipe">
        レシピを見る
      </OutboundRecipeLink>,
    );
    fireEvent(
      screen.getByRole("link"),
      new MouseEvent("auxclick", { bubbles: true, button: 1 }),
    );
    expect(tracked).toHaveBeenCalledWith({ type: "outbound_click", recipeId: "r1" });
  });
});

describe("MadeItPrompt", () => {
  it("2つのボタンを出し、押した答えを送ってお礼に変わる", () => {
    render(<MadeItPrompt recipeId="r1" />);
    expect(screen.getByRole("button", { name: "うまくできた" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "うまくいかなかった" }));

    expect(tracked).toHaveBeenCalledWith({
      type: "made_it",
      recipeId: "r1",
      result: "failure",
    });
    expect(screen.getByRole("status").textContent).toContain("うまくいかなかった");
    expect(screen.queryByRole("button", { name: "うまくできた" })).toBeNull();
  });

  it("答えたレシピは、次に開いたときもお礼を出して聞き直さない", () => {
    window.localStorage.setItem("komeko-made-it:r1", "success");
    render(<MadeItPrompt recipeId="r1" />);
    expect(screen.getByRole("status").textContent).toContain("うまくできた");
    expect(screen.queryByRole("button", { name: "うまくいかなかった" })).toBeNull();
    expect(tracked).not.toHaveBeenCalled();
  });

  it("別のレシピの答えは引き継がない", () => {
    window.localStorage.setItem("komeko-made-it:r1", "success");
    render(<MadeItPrompt recipeId="r2" />);
    expect(screen.getByRole("button", { name: "うまくできた" })).toBeTruthy();
  });

  it("押し間違えたら「答えを変える」で選び直せる", () => {
    render(<MadeItPrompt recipeId="r1" />);
    fireEvent.click(screen.getByRole("button", { name: "うまくできた" }));
    fireEvent.click(screen.getByRole("button", { name: "答えを変える" }));
    expect(window.localStorage.getItem("komeko-made-it:r1")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "うまくいかなかった" }));
    expect(tracked).toHaveBeenLastCalledWith({
      type: "made_it",
      recipeId: "r1",
      result: "failure",
    });
    expect(window.localStorage.getItem("komeko-made-it:r1")).toBe("failure");
  });
});

describe("RecipeFilters の銘柄選択", () => {
  it("銘柄を選んだときだけ送り、「すべて」に戻したときは送らない", () => {
    render(
      <RecipeFilters
        recipes={[]}
        breadTypes={[]}
        brands={[{ id: "b1", name: "パン用米粉" }]}
      />,
    );
    const select = screen.getAllByRole("combobox")[0];
    fireEvent.change(select, { target: { value: "b1" } });
    expect(tracked).toHaveBeenCalledWith({ type: "brand_select", brandId: "b1" });

    tracked.mockClear();
    fireEvent.change(select, { target: { value: "" } });
    expect(tracked).not.toHaveBeenCalled();
  });
});
