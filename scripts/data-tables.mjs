// データをリポジトリのファイル（data/*.json）で管理するための共通定義。
// data-export.mjs（DB → ファイル）と data-sync.mjs（ファイル → DB）が使う。

/** 外部キーの依存順（親 → 子）。同期はこの順でupsertし、削除は逆順で行う */
export const TABLES = [
  "makers",
  "bread_types",
  "result_tags",
  "flour_brands",
  "recipes",
  "recipe_flour_map",
  "recipe_flour_result_tags",
  "reviews",
  "recipe_specified_flours",
];

/** 1回の同期で1テーブルから消してよい行数の上限（ファイル破損などによる大量削除を防ぐ） */
export const MAX_DELETES_PER_TABLE = 10;

/** 差分が読みやすいよう、行はidで、各行のキーは名前順で並べる */
export function normalizeRows(rows) {
  return [...rows]
    .sort((a, b) => String(a.id).localeCompare(String(b.id)))
    .map((row) =>
      Object.fromEntries(Object.keys(row).sort().map((k) => [k, row[k]])),
    );
}

/** data/<table>.json の中身（末尾改行つき） */
export function serializeRows(rows) {
  return JSON.stringify(normalizeRows(rows), null, 2) + "\n";
}

/** DBにあってファイルにない行のid（＝削除対象） */
export function idsToDelete(dbIds, fileRows) {
  const keep = new Set(fileRows.map((r) => r.id));
  return dbIds.filter((id) => !keep.has(id)).sort();
}
