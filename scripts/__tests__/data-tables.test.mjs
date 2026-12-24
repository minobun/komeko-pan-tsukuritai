// data/*.json でデータを管理する仕組みの共通ロジック
import { describe, expect, it } from "vitest";
import {
  TABLES,
  idsToDelete,
  normalizeRows,
  serializeRows,
} from "../data-tables.mjs";

describe("TABLES", () => {
  it("親テーブルが子テーブルより先に並ぶ", () => {
    const before = (a, b) =>
      TABLES.indexOf(a) < TABLES.indexOf(b);
    expect(before("makers", "flour_brands")).toBe(true);
    expect(before("bread_types", "recipes")).toBe(true);
    expect(before("recipes", "recipe_flour_map")).toBe(true);
    expect(before("flour_brands", "recipe_flour_map")).toBe(true);
    expect(before("recipe_flour_map", "reviews")).toBe(true);
    expect(before("recipe_flour_map", "recipe_flour_result_tags")).toBe(true);
    expect(before("result_tags", "recipe_flour_result_tags")).toBe(true);
    expect(before("recipes", "recipe_specified_flours")).toBe(true);
  });
});

describe("normalizeRows / serializeRows", () => {
  it("行をidで、キーを名前順で並べる", () => {
    const rows = [
      { name: "b", id: "2" },
      { name: "a", id: "1" },
    ];
    expect(normalizeRows(rows)).toEqual([
      { id: "1", name: "a" },
      { id: "2", name: "b" },
    ]);
    expect(Object.keys(normalizeRows(rows)[0])).toEqual(["id", "name"]);
  });

  it("2スペースのJSONで末尾に改行をつける", () => {
    expect(serializeRows([{ id: "1" }])).toBe('[\n  {\n    "id": "1"\n  }\n]\n');
  });
});

describe("idsToDelete", () => {
  it("DBにあってファイルにないidだけを返す", () => {
    expect(idsToDelete(["3", "1", "2"], [{ id: "1" }])).toEqual(["2", "3"]);
  });

  it("ファイルにすべてあれば空", () => {
    expect(idsToDelete(["1"], [{ id: "1" }, { id: "9" }])).toEqual([]);
  });
});
