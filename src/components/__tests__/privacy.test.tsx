// プライバシーポリシー（/privacy）と、送信を止めるスイッチ
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PrivacyPage from "@/app/privacy/page";
import { isUsageOptedOut } from "@/lib/usage-consent";
import { SiteFooter } from "../site-footer";
import { UsageOptOutToggle } from "../usage-opt-out-toggle";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl;
});

describe("UsageOptOutToggle", () => {
  it("最初はオンで、外すとこのブラウザから送らない設定になる", () => {
    render(<UsageOptOutToggle />);
    const box = screen.getByRole("checkbox", { name: "利用状況を送信する" });
    expect((box as HTMLInputElement).checked).toBe(true);

    fireEvent.click(box);
    expect((box as HTMLInputElement).checked).toBe(false);
    expect(isUsageOptedOut()).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("送信しません");

    fireEvent.click(box);
    expect(isUsageOptedOut()).toBe(false);
  });

  it("ブラウザが追跡拒否（GPC）を出しているときは、オフのまま変えられないことを伝える", () => {
    Object.defineProperty(navigator, "globalPrivacyControl", {
      value: true,
      configurable: true,
    });
    render(<UsageOptOutToggle />);
    const box = screen.getByRole("checkbox", { name: "利用状況を送信する" }) as HTMLInputElement;
    expect(box.checked).toBe(false);
    expect(box.disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("Global Privacy Control");
  });
});

describe("プライバシーポリシーのページ", () => {
  it("外部送信の送信先・送る情報・目的と、送信を止めるスイッチを載せる", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("heading", { level: 1, name: "プライバシーポリシー" })).toBeTruthy();
    const table = screen.getByRole("table");
    expect(table.textContent).toContain("Vercel Web Analytics");
    expect(table.textContent).toContain("Supabase");
    expect(table.textContent).toContain("タブごとの乱数ID");
    expect(screen.getByRole("checkbox", { name: "利用状況を送信する" })).toBeTruthy();
  });

  it("フッターからいつでも開ける", () => {
    render(<SiteFooter />);
    const link = screen.getByRole("link", { name: "プライバシーポリシー" });
    expect(link.getAttribute("href")).toBe("/privacy");
  });
});
