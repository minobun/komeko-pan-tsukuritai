import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Tag, TagGroup } from "../tag";

afterEach(cleanup);

describe("TagGroup", () => {
  it("見出しとラベルを1行にまとめて出す", () => {
    render(
      <TagGroup label="材料">
        <Tag>グルテンフリー</Tag>
        <Tag>油なし</Tag>
      </TagGroup>,
    );
    const group = screen.getByRole("group", { name: "材料" });
    expect(group.textContent).toBe("材料グルテンフリー油なし");
  });

  it("中身が空なら何も出さない", () => {
    const { container } = render(
      <TagGroup label="確認">
        {false}
        {null}
      </TagGroup>,
    );
    expect(container.innerHTML).toBe("");
  });
});
