// 銘柄の販売状況の表示（廃番 / 販売状況不明 / 販売中）
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { FlourBrand } from "@/lib/types";
import { BrandChips } from "../brand-card";

afterEach(cleanup);

function makeBrand(is_discontinued: boolean | null): FlourBrand {
  return {
    is_discontinued,
    has_gluten: false,
    has_psyllium: false,
    is_bread_use: false,
  } as unknown as FlourBrand;
}

describe("BrandChips の販売状況", () => {
  it("廃番なら「廃番」を出す", () => {
    render(<BrandChips brand={makeBrand(true)} />);
    expect(screen.getByText("廃番")).toBeDefined();
    expect(screen.queryByText("販売状況不明")).toBeNull();
  });

  it("不明（null）なら「販売状況不明」を出し、「廃番」は出さない", () => {
    render(<BrandChips brand={makeBrand(null)} />);
    expect(screen.getByText("販売状況不明")).toBeDefined();
    expect(screen.queryByText("廃番")).toBeNull();
  });

  it("販売中なら販売状況のラベルを出さない", () => {
    render(<BrandChips brand={makeBrand(false)} />);
    expect(screen.queryByText("廃番")).toBeNull();
    expect(screen.queryByText("販売状況不明")).toBeNull();
  });
});
