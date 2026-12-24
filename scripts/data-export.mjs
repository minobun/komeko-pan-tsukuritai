// Supabase → data/*.json に書き出す（データをファイル管理に移すとき・ずれを確認するとき用）。
// 読み取りだけなので Publishable key で足りる（全テーブルが匿名読み取り可のRLS）。
//
// 必要な環境変数:
//   SUPABASE_URL      … Supabaseプロジェクトのurl
//   SUPABASE_PUBLISHABLE_KEY … Publishable key（読み取り専用。旧 anon キーの後継）
import { mkdir, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { TABLES, serializeRows } from "./data-tables.mjs";

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`環境変数 ${name} が設定されていません`);
    process.exit(1);
  }
  return value;
}

const supabase = createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_PUBLISHABLE_KEY"), {
  auth: { persistSession: false },
});

/** 1000件ずつページングして全行を取る */
async function fetchAll(table) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

await mkdir("data", { recursive: true });
for (const table of TABLES) {
  const rows = await fetchAll(table);
  await writeFile(`data/${table}.json`, serializeRows(rows));
  console.log(`${table}: ${rows.length}件`);
}
